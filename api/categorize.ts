import type { VercelRequest, VercelResponse } from "@vercel/node";

// Gemini is used for ONE job only: attach labels (subject, topic, difficulty, type, marks) to questions
// that already exist. It never receives a request to rewrite, solve or return question text,
// and this endpoint only ever returns {id, subject, topic, difficulty, type, marks}.
// Questions that contain a figure can come with small images so the model can actually see the diagram.

export const config = { maxDuration: 60 };

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const MAX_BATCH = 25; // questions per request (keeps body + output small)
const MAX_IMAGES_PER_Q = 2;
const MAX_IMAGE_B64 = 400_000; // characters of base64 per image (~300 KB)
const MAX_TEXT = 2500; // characters of question text sent per question

// KEEP IN SYNC with src/lib/taxonomy.ts. Subject names must match the strings used in
// src/data/questions.ts so imported questions group with the existing volumes.
const TAXONOMY: Record<string, string[]> = {
  "Volume I — General Aptitude": [
    "Verbal Ability",
    "Numerical Ability",
    "Analytical Aptitude",
    "Spatial Aptitude",
    "Other",
  ],
  "Volume II — Probability & Statistics": [
    "Counting & Combinatorics",
    "Conditional Probability & Bayes' Theorem",
    "Random Variables & Distributions",
    "Expectation, Variance & Moments",
    "Joint Distributions & Covariance",
    "Central Limit Theorem & Inference",
    "Descriptive Statistics",
    "Other",
  ],
  "Volume III — Linear Algebra": [
    "Vector Spaces & Independence",
    "Matrices & Determinants",
    "Systems of Linear Equations",
    "Eigenvalues & Eigenvectors",
    "Projections & Orthogonality",
    "Matrix Decompositions (LU, SVD)",
    "Other",
  ],
  "Volume IV — Calculus & Optimization": [
    "Limits & Continuity",
    "Differentiation",
    "Integration",
    "Maxima, Minima & Optimization",
    "Gradients & Multivariable Calculus",
    "Other",
  ],
  "Volume V — Programming, Data Structures & Algorithms": [
    "Programming in Python",
    "Arrays, Stacks, Queues & Linked Lists",
    "Trees & Graphs",
    "Searching & Sorting",
    "Algorithm Analysis & Complexity",
    "Dynamic Programming & Greedy",
    "Graph Algorithms",
    "Other",
  ],
  "Volume VI — Database Management Systems": [
    "ER Model",
    "Relational Algebra & Calculus",
    "SQL",
    "Normalization & Functional Dependencies",
    "Transactions & Concurrency",
    "Indexing & File Organization",
    "Data Warehousing",
    "Other",
  ],
  "Volume VII — Machine Learning": [
    "Regression",
    "Classification",
    "SVM & Kernels",
    "Decision Trees & Ensembles",
    "Neural Networks",
    "Clustering",
    "Dimensionality Reduction (PCA)",
    "Bias-Variance & Model Evaluation",
    "Other",
  ],
  "Volume VIII — Artificial Intelligence": [
    "Uninformed Search",
    "Informed Search (A*)",
    "Adversarial Search (Minimax, Alpha-Beta)",
    "Propositional Logic",
    "First-Order Logic",
    "Reasoning Under Uncertainty",
    "Other",
  ],
  "Volume IX — Outside GATE DA Syllabus": [
    "Theory of Computation",
    "Operating Systems",
    "Computer Networks",
    "Compiler Design",
    "Computer Organization & Architecture",
    "Digital Logic",
    "Discrete Mathematics",
    "Other",
  ],
};

const ALL_SUBJECTS = Object.keys(TAXONOMY);
const ALL_TOPICS = Array.from(new Set(Object.values(TAXONOMY).flat()));

type InQuestion = {
  id: string;
  qNo?: string;
  marks?: number;
  marksFromHeader?: boolean;
  type?: string;
  questionText: string;
  options?: string[];
  images?: string[]; // data URLs (jpeg/png), small thumbnails of the figures
};

type QType = "MCQ" | "MSQ" | "NAT";
type Label = { id: string; subject: string; topic: string; difficulty: number; type: QType; marks: 1 | 2 };

const IMG_RE = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/;

function cleanImages(images: unknown): { mime: string; data: string }[] {
  if (!Array.isArray(images)) return [];
  const out: { mime: string; data: string }[] = [];
  for (const img of images.slice(0, MAX_IMAGES_PER_Q)) {
    if (typeof img !== "string") continue;
    const m = IMG_RE.exec(img);
    if (m && m[2].length <= MAX_IMAGE_B64) out.push({ mime: m[1], data: m[2] });
  }
  return out;
}

function buildPrompt(batch: InQuestion[]): string {
  const taxonomyText = ALL_SUBJECTS.map((s) => `- ${s}: ${TAXONOMY[s].join(" | ")}`).join("\n");

  const items = batch.map((q) => ({
    id: q.id,
    questionNumber: q.qNo ?? null,
    question: q.questionText.slice(0, MAX_TEXT),
    options: (q.options ?? []).map((o) => o.slice(0, 400)),
    hasFigureImage: cleanImages(q.images).length > 0,
    // Hints from the PDF parser. They are guesses and you may override them.
    parserHint: {
      type: q.type ?? null,
      marks: q.marks ?? null,
      marksCameFromSectionHeader: !!q.marksFromHeader,
    },
  }));

  return `You are labelling previous-year GATE exam questions for a GATE Data Science & AI (DA) question bank.

YOUR ONLY TASK is to attach labels. Do NOT rewrite, correct, solve or summarise any question, and do NOT return any question text.

For each question return:
- "id": copy it exactly as given.
- "subject": the single best-fitting subject from the list below. The paper may be a CS/other-branch paper: if the question is not in the GATE DA syllabus, use the "Outside GATE DA Syllabus" subject.
- "topic": the single best-fitting topic from the topics listed under that subject. Use "Other" only if nothing fits.
- "difficulty": integer 1-5 (rubric below).
- "type": "MCQ", "MSQ" or "NAT".
- "marks": 1 or 2.

Question type:
- NAT = the answer is a number to be typed in; there are no answer options.
- MSQ = one OR MORE options can be correct. Strong signals: "one or more", "is/are", "are/is", "select all", "which of the following statements are correct".
- MCQ = exactly one option is correct (usually "Which one of the following...", "is", "the value of ...").
- If a figure image shows the options, the question still has options: it is MCQ or MSQ, not NAT.

Marks (1 or 2):
- Use the parser hint when "marksCameFromSectionHeader" is true: it was read from the paper itself.
- Otherwise use the standard GATE layout by questionNumber: Q1-Q5 = 1 mark, Q6-Q10 = 2 marks, Q11-Q35 = 1 mark, Q36-Q65 = 2 marks. If questionNumber is missing, judge from the amount of work required.

Difficulty rubric (judge how hard it is for a well-prepared GATE candidate; marks are a hint, not a rule):
1 = direct recall or a single formula/definition
2 = one-step application
3 = multi-step reasoning or a moderate calculation
4 = combines several concepts or needs a long/tricky calculation
5 = among the hardest: deep multi-concept reasoning, easy to get wrong

Allowed subjects and topics:
${taxonomyText}

The text may contain extraction noise from a PDF (flattened maths, odd spacing, stray axis labels). Where "hasFigureImage" is true, the figure image(s) for that question follow the JSON, each introduced by its id: look at them. Label based on the most likely intended meaning.

Questions (JSON):
${JSON.stringify(items)}`;
}

const RESPONSE_SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      id: { type: "STRING" },
      subject: { type: "STRING", enum: ALL_SUBJECTS },
      topic: { type: "STRING", enum: ALL_TOPICS },
      difficulty: { type: "INTEGER" },
      type: { type: "STRING", enum: ["MCQ", "MSQ", "NAT"] },
      marks: { type: "INTEGER" },
    },
    required: ["id", "subject", "topic", "difficulty", "type", "marks"],
    propertyOrdering: ["id", "subject", "topic", "difficulty", "type", "marks"],
  },
};

async function callGemini(batch: InQuestion[], apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

  const parts: any[] = [{ text: buildPrompt(batch) }];
  for (const q of batch) {
    const imgs = cleanImages(q.images);
    if (imgs.length === 0) continue;
    parts.push({ text: `Figure image(s) for question id ${q.id}:` });
    for (const img of imgs) parts.push({ inlineData: { mimeType: img.mime, data: img.data } });
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50_000);
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey, // header, not ?key=, so the key never appears in URLs/logs
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 4096,
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
          },
        }),
        signal: controller.signal,
      });

      if ((r.status === 429 || r.status === 503) && attempt === 0) {
        await new Promise((res) => setTimeout(res, 1500));
        continue;
      }
      if (!r.ok) {
        const body = await r.text();
        throw new Error(`Gemini HTTP ${r.status}: ${body.slice(0, 200)}`);
      }
      const data = (await r.json()) as any;
      return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("Gemini is rate-limited or unavailable. Try again shortly.");
}

/** Keep the AI's type honest against what we can actually see: options and figures. */
function reconcileType(aiType: unknown, q: InQuestion): QType {
  const hasOptions = (q.options?.length ?? 0) >= 2;
  const hasFigure = cleanImages(q.images).length > 0;
  let t: QType = aiType === "MSQ" || aiType === "NAT" || aiType === "MCQ" ? aiType : ((q.type as QType) ?? "MCQ");
  if (hasOptions && t === "NAT") t = q.type === "MSQ" ? "MSQ" : "MCQ"; // options present => not NAT
  if (!hasOptions && !hasFigure && t !== "NAT") t = "NAT"; // nothing to choose from => NAT
  return t;
}

function reconcileMarks(aiMarks: unknown, q: InQuestion): 1 | 2 {
  if (q.marksFromHeader && (q.marks === 1 || q.marks === 2)) return q.marks; // read from the paper itself
  return Math.round(Number(aiMarks)) === 2 ? 2 : Math.round(Number(aiMarks)) === 1 ? 1 : q.marks === 2 ? 2 : 1;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
  }

  const input = req.body?.questions as InQuestion[] | undefined;
  if (!Array.isArray(input) || input.length === 0) {
    return res.status(400).json({ error: "Send a non-empty `questions` array." });
  }
  if (input.length > MAX_BATCH) {
    return res.status(413).json({ error: `Send at most ${MAX_BATCH} questions per request.` });
  }
  if (!input.every((q) => q && typeof q.id === "string" && typeof q.questionText === "string")) {
    return res.status(400).json({ error: "Each question needs a string `id` and `questionText`." });
  }

  const byId = new Map(input.map((q) => [q.id, q]));

  try {
    const raw = await callGemini(input, apiKey);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Unexpected response shape.");

    const results: Label[] = [];
    const seen = new Set<string>();

    for (const item of parsed) {
      if (!item || typeof item.id !== "string") continue;
      const q = byId.get(item.id);
      if (!q || seen.has(item.id)) continue; // ignore invented/duplicate ids
      if (!ALL_SUBJECTS.includes(item.subject)) continue;

      const topic = TAXONOMY[item.subject].includes(item.topic) ? item.topic : "Other";
      const d = Math.round(Number(item.difficulty));
      const difficulty = Number.isFinite(d) ? Math.min(5, Math.max(1, d)) : 3;

      seen.add(item.id);
      results.push({
        id: item.id,
        subject: item.subject,
        topic,
        difficulty,
        type: reconcileType(item.type, q),
        marks: reconcileMarks(item.marks, q),
      });
    }

    const failed = [...byId.keys()].filter((id) => !seen.has(id));
    return res.status(200).json({ results, failed });
  } catch (err: any) {
    console.error("categorize failed:", err?.message);
    return res.status(502).json({ error: "Categorization failed. Please retry." });
  }
}
