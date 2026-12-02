import type { Question } from "../data/questions";
import { UNCATEGORIZED } from "./taxonomy";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** One line of text on a PDF page. `y` is the baseline in PDF units (origin bottom-left). */
export interface PdfLine {
  text: string;
  page: number; // 1-based
  y: number;
  h: number; // font height
  x0: number;
  x1: number;
}

/** A text run's bounding box in PDF units (used to tell text apart from drawings). */
export interface TextBox {
  x: number;
  y: number; // baseline
  w: number;
  h: number;
}

export interface PdfPageData {
  page: number; // 1-based
  width: number;
  height: number;
  lines: PdfLine[];
  boxes: TextBox[];
}

/** A diagram / graph / table / picture found on a page. Coordinates are PDF units. */
export interface Figure {
  page: number;
  left: number;
  right: number;
  top: number; // larger y
  bottom: number; // smaller y
  dataUrl: string; // full-quality crop, stored with the question
  thumbUrl: string; // small crop, sent to the AI so it can "see" the figure
}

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
  categorized: boolean; // true once the AI (or the user) has set the labels
  needsReview: boolean; // extraction looked shaky
  source: string; // original file name
  images: string[]; // figures cropped from the PDF (data URLs)
  thumbs: string[]; // small versions of `images`, only used for the AI call
  marksFromHeader: boolean; // marks came from a "carry N marks each" header (not a guess)
  anchor: { page: number; y: number }; // where the question starts in the PDF
}

/* ------------------------------------------------------------------ */
/* 1. Turn a loaded pdf.js document into lines of text per page        */
/* ------------------------------------------------------------------ */

/** `doc` is a pdf.js PDFDocumentProxy (duck-typed so this file stays dependency-free). */
export async function pagesFromDoc(doc: any): Promise<PdfPageData[]> {
  const pages: PdfPageData[] = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();

    const items = (content.items as any[])
      .filter((i) => typeof i.str === "string" && i.str.trim() !== "")
      .map((i) => ({
        str: i.str as string,
        x: i.transform[4] as number,
        y: i.transform[5] as number,
        w: (i.width ?? 0) as number,
        h: Math.abs((i.height as number) || (i.transform[3] as number) || 10),
      }));

    // Top-to-bottom, then group items whose baselines are within 3pt into one row.
    const sorted = [...items].sort((a, b) => b.y - a.y);
    const rows: (typeof items)[] = [];
    for (const it of sorted) {
      const row = rows[rows.length - 1];
      if (row && Math.abs(row[0].y - it.y) <= 3) row.push(it);
      else rows.push([it]);
    }

    const lines: PdfLine[] = [];
    for (const row of rows) {
      row.sort((a, b) => a.x - b.x);
      let text = "";
      let prevEnd = -Infinity;
      for (const it of row) {
        if (text && it.x - prevEnd > 1) text += " ";
        text += it.str;
        prevEnd = it.x + it.w;
      }
      text = text.replace(/\s+/g, " ").trim();
      if (!text) continue;
      lines.push({
        text,
        page: p,
        y: row[0].y,
        h: Math.max(...row.map((r) => r.h)),
        x0: row[0].x,
        x1: Math.max(...row.map((r) => r.x + r.w)),
      });
    }

    pages.push({
      page: p,
      width: vp.width,
      height: vp.height,
      lines,
      boxes: items.map((i) => ({ x: i.x, y: i.y, w: i.w, h: i.h })),
    });
  }
  return pages;
}

/* ------------------------------------------------------------------ */
/* 2. Clean up + split into questions                                  */
/* ------------------------------------------------------------------ */

const MARKS_RE = /carry\s+(one|two|1|2)\s+marks?\s+each/i;
const Q_START = /^Q\.?\s*(\d{1,3})\s*[.):\-–]?\s*(.*)$/i;
const NUM_START = /^(\d{1,3})\s*[.)]\s+(.*)$/;
const OPTION_LABEL = /^\(?[A-D]\)/;

/** Drop headers/footers/page numbers: lines that repeat (digits ignored) on most pages. */
export function dropRepeatedLines(pages: PdfPageData[]): PdfLine[] {
  const norm = (s: string) => s.replace(/\d+/g, "#").toLowerCase();
  const counts = new Map<string, number>();
  pages.forEach((pg) => new Set(pg.lines.map((l) => norm(l.text))).forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1)));

  const threshold = Math.max(3, Math.ceil(pages.length * 0.6));
  const isRepeated = (l: PdfLine) =>
    pages.length >= 3 &&
    (counts.get(norm(l.text)) ?? 0) >= threshold &&
    !OPTION_LABEL.test(l.text) &&
    !Q_START.test(l.text);

  return pages.flatMap((p) => p.lines).filter((l) => !isRepeated(l));
}

/**
 * Remove text that is part of a figure (axis labels, node names, table cells...). The figure is kept as an
 * image instead, so that text would only pollute the question. Option labels "(A)".."(D)" are kept so
 * MCQ/MSQ detection still works when the options themselves are pictures.
 */
export function dropFigureText(lines: PdfLine[], figures: Figure[]): PdfLine[] {
  if (figures.length === 0) return lines;
  return lines.filter((l) => {
    if (OPTION_LABEL.test(l.text) || Q_START.test(l.text)) return true;
    const cy = l.y + l.h * 0.3;
    return !figures.some(
      (f) => f.page === l.page && cy <= f.top && cy >= f.bottom && l.x1 >= f.left && l.x0 <= f.right
    );
  });
}

/** A header/logo repeats on most pages at the same spot; that is not a question figure. */
export function dropRepeatedFigures(figures: Figure[], pages: PdfPageData[]): Figure[] {
  if (pages.length < 3) return figures;
  const key = (f: Figure) => {
    const p = pages.find((x) => x.page === f.page)!;
    return [f.left / p.width, f.right / p.width, f.top / p.height, f.bottom / p.height]
      .map((v) => Math.round(v * 20))
      .join(",");
  };
  const counts = new Map<string, number>();
  figures.forEach((f) => counts.set(key(f), (counts.get(key(f)) ?? 0) + 1));
  const threshold = Math.max(3, Math.ceil(pages.length * 0.5));
  return figures.filter((f) => (counts.get(key(f)) ?? 0) < threshold);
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
  lines: PdfLine[],
  opts: { year: string; source: string }
): DraftQuestion[] {
  const useQ = lines.some((l) => !MARKS_RE.test(l.text) && Q_START.test(l.text));
  const startRe = useQ ? Q_START : NUM_START;

  let marks = 1;
  let marksFromHeader = false;
  let last = 0;
  const blocks: {
    n: number;
    marks: number;
    marksFromHeader: boolean;
    anchor: { page: number; y: number };
    text: string[];
  }[] = [];

  for (const line of lines) {
    const m = MARKS_RE.exec(line.text);
    if (m) {
      marks = /two|2/i.test(m[1]) ? 2 : 1;
      marksFromHeader = true;
      continue; // e.g. "Q.1 – Q.5 carry one mark each" is a section header, not a question
    }
    const s = startRe.exec(line.text);
    // Numbers must be sequential, so "2. something" inside a question body is not a new question.
    if (s && Number(s[1]) === last + 1) {
      last = Number(s[1]);
      blocks.push({
        n: last,
        marks,
        marksFromHeader,
        anchor: { page: line.page, y: line.y },
        text: s[2] ? [s[2]] : [],
      });
      continue;
    }
    if (blocks.length) blocks[blocks.length - 1].text.push(line.text);
  }

  return blocks.map((b) => {
    const body = b.text
      .join(" ")
      .replace(/END OF (THE )?QUESTION PAPER.*/i, "")
      .replace(/\s+/g, " ")
      .trim();
    const { stem, options } = splitOptions(body);

    // "one or more" and "is/are" both signal a multiple-select question in GATE papers.
    const type: DraftQuestion["type"] =
      options.length >= 2 ? (/one or more|\bis\s*\/\s*are\b|\bare\s*\/\s*is\b/i.test(stem) ? "MSQ" : "MCQ") : "NAT";

    const needsReview =
      stem.length < 20 ||
      /[�-]/.test(body) ||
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
      images: [],
      thumbs: [],
      marksFromHeader: b.marksFromHeader,
      anchor: b.anchor,
    };
  });
}

/**
 * Give every figure to the question it belongs to: the last question that starts above it in reading order
 * (so a figure at the top of the next page still goes to the question that continues from the previous page).
 */
export function attachFigures(drafts: DraftQuestion[], figures: Figure[]): DraftQuestion[] {
  if (figures.length === 0) return drafts;
  const ordered = [...figures].sort((a, b) => a.page - b.page || b.top - a.top);

  return drafts.map((d, i) => {
    const next = drafts[i + 1];
    const mine = ordered.filter((f) => {
      const cy = (f.top + f.bottom) / 2;
      const afterStart = f.page > d.anchor.page || (f.page === d.anchor.page && cy < d.anchor.y);
      const beforeNext = !next || f.page < next.anchor.page || (f.page === next.anchor.page && cy >= next.anchor.y);
      return afterStart && beforeNext;
    });
    if (mine.length === 0) return d;
    return {
      ...d,
      images: mine.map((f) => f.dataUrl),
      thumbs: mine.map((f) => f.thumbUrl),
      needsReview: true, // a human should glance at the crop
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
    images: d.images.length ? d.images : undefined,
  };
}
