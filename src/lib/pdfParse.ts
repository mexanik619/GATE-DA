import type { Question } from "../data/questions";
import { UNCATEGORIZED } from "./taxonomy";

export interface DraftQuestion {
  id: string;
  year: string;
  qNo: string;
  type: "MCQ" | "MSQ" | "NAT";
  marks: number;
  questionText: string;
  options: { label: string; text: string }[];
  correctAnswer: string;
  subject: string;
  topic: string;
  difficulty: number;
  categorized: boolean; // true once Gemini (or the user) has set subject/topic/difficulty
  needsReview: boolean; // extraction looked shaky
  source: string; // original file name
}

/* ------------------------------------------------------------------ */
/* 1. Turn a loaded pdf.js document into lines of text per page        */
/* ------------------------------------------------------------------ */

/** `doc` is a pdf.js PDFDocumentProxy (duck-typed so this file stays dependency-free). */
export async function pagesFromDoc(doc: any): Promise<string[][]> {
  const pages: string[][] = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();

    const items = (content.items as any[])
      .filter((i) => typeof i.str === "string" && i.str.trim() !== "")
      .map((i) => ({
        str: i.str as string,
        x: i.transform[4] as number,
        y: i.transform[5] as number,
        w: (i.width ?? 0) as number,
      }));

    // Top-to-bottom, then group items whose baselines are within 3pt into one row.
    items.sort((a, b) => b.y - a.y);
    const rows: (typeof items)[] = [];
    for (const it of items) {
      const row = rows[rows.length - 1];
      if (row && Math.abs(row[0].y - it.y) <= 3) row.push(it);
      else rows.push([it]);
    }

    pages.push(
      rows
        .map((row) => {
          row.sort((a, b) => a.x - b.x);
          let line = "";
          let prevEnd = -Infinity;
          for (const it of row) {
            if (line && it.x - prevEnd > 1) line += " ";
            line += it.str;
            prevEnd = it.x + it.w;
          }
          return line.replace(/\s+/g, " ").trim();
        })
        .filter(Boolean)
    );
  }
  return pages;
}

/* ------------------------------------------------------------------ */
/* 2. Clean up + split into questions                                  */
/* ------------------------------------------------------------------ */

const MARKS_RE = /carry\s+(one|two|1|2)\s+marks?\s+each/i;
const Q_START = /^Q\.?\s*(\d{1,3})\s*[.):\-–]?\s*(.*)$/i;
const NUM_START = /^(\d{1,3})\s*[.)]\s+(.*)$/;

/** Drop headers/footers/page numbers: lines that repeat (digits ignored) on most pages. */
export function dropRepeatedLines(pages: string[][]): string[] {
  const norm = (s: string) => s.replace(/\d+/g, "#").toLowerCase();
  const counts = new Map<string, number>();
  pages.forEach((pg) => new Set(pg.map(norm)).forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1)));

  const threshold = Math.max(3, Math.ceil(pages.length * 0.6));
  const isRepeated = (l: string) =>
    pages.length >= 3 &&
    (counts.get(norm(l)) ?? 0) >= threshold &&
    !/^\(?[A-D]\)/.test(l) &&
    !Q_START.test(l);

  return pages.flat().filter((l) => !isRepeated(l));
}

function splitOptions(body: string): { stem: string; options: { label: string; text: string }[] } {
  const labels = ["A", "B", "C", "D"];
  const pos: number[] = [];
  let from = 0;
  for (const l of labels) {
    const i = body.indexOf(`(${l})`, from);
    if (i === -1) break;
    pos.push(i);
    from = i + 3;
  }
  if (pos.length < 2) return { stem: body.trim(), options: [] };

  const options = pos.map((start, k) => ({
    label: labels[k],
    text: body.slice(start + 3, pos[k + 1] ?? body.length).trim(),
  }));
  return { stem: body.slice(0, pos[0]).trim(), options };
}

const slug = (s: string) =>
  s
    .replace(/\.pdf$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);

export function parseQuestions(
  lines: string[],
  opts: { year: string; source: string }
): DraftQuestion[] {
  const useQ = lines.some((l) => !MARKS_RE.test(l) && Q_START.test(l));
  const startRe = useQ ? Q_START : NUM_START;

  let marks = 1;
  let last = 0;
  const blocks: { n: number; marks: number; text: string[] }[] = [];

  for (const line of lines) {
    const m = MARKS_RE.exec(line);
    if (m) {
      marks = /two|2/i.test(m[1]) ? 2 : 1;
      continue; // e.g. "Q.1 – Q.5 carry one mark each" is a section header, not a question
    }
    const s = startRe.exec(line);
    // Numbers must be sequential, so "2. something" inside a question body is not a new question.
    if (s && Number(s[1]) === last + 1) {
      last = Number(s[1]);
      blocks.push({ n: last, marks, text: s[2] ? [s[2]] : [] });
      continue;
    }
    if (blocks.length) blocks[blocks.length - 1].text.push(line);
  }

  return blocks.map((b) => {
    const body = b.text
      .join(" ")
      .replace(/END OF (THE )?QUESTION PAPER.*/i, "")
      .replace(/\s+/g, " ")
      .trim();
    const { stem, options } = splitOptions(body);

    const type: DraftQuestion["type"] =
      options.length >= 2 ? (/one or more/i.test(stem) ? "MSQ" : "MCQ") : "NAT";

    const needsReview =
      stem.length < 20 ||
      /[\uFFFD\uE000-\uF8FF]/.test(body) ||
      (type !== "NAT" && options.length < 4);

    return {
      id: `pyq-${opts.year}-${slug(opts.source)}-q${b.n}`,
      year: opts.year,
      qNo: `Q${b.n}`,
      type,
      marks: b.marks,
      questionText: stem,
      options,
      correctAnswer: "",
      subject: UNCATEGORIZED,
      topic: UNCATEGORIZED,
      difficulty: 3,
      categorized: false,
      needsReview,
      source: opts.source,
    };
  });
}

/* ------------------------------------------------------------------ */
/* 3. Convert a reviewed draft into the app's Question shape           */
/* ------------------------------------------------------------------ */

export function draftToQuestion(d: DraftQuestion): Question {
  return {
    id: d.id,
    year: d.year,
    qNo: d.qNo,
    type: d.type,
    marks: d.marks,
    difficulty: d.difficulty,
    topic: d.topic,
    subject: d.subject,
    subtopic: d.topic,
    questionText: d.questionText,
    options: d.options.length ? d.options : undefined,
    correctAnswer: d.correctAnswer.trim(),
    solutionDerivation: "Official solution is not included for this imported previous-year question.",
  };
}
