import type { VercelRequest, VercelResponse } from "@vercel/node";

// Gemini is used for ONE job only: attach labels (subject, topic, difficulty) to questions
// that already exist. It never receives a request to rewrite, solve or return question text,
// and this endpoint only ever returns {id, subject, topic, difficulty}.

export const config = { maxDuration: 60 };

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const MAX_BATCH = 25; // questions per request (keeps body + output small)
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
};

const ALL_SUBJECTS = Object.keys(TAXONOMY);
const ALL_TOPICS = Array.from(new Set(Object.values(TAXONOMY).flat()));

type InQuestion = {
  id: string;
  marks?: number;
  type?: string;
  questionText: string;
  options?: string[];
};

type Label = { id: string; subject: string; topic: string; difficulty: number };

function buildPrompt(batch: InQuestion[]): string {
  const taxonomyText = ALL_SUBJECTS.map((s) => `- ${s}: ${TAXONOMY[s].join(" | ")}`).join("\n");

  const items = batch.map((q) => ({
    id: q.id,
    marks: q.marks ?? 1,
    type: q.type ?? "MCQ",
    question: q.questionText.slice(0, MAX_TEXT),
    options: (q.options ?? []).map((o) => o.slice(0, 400)),
  }));

  return `You are labelling previous-year GATE Data Science & AI (DA) exam questions.

YOUR ONLY TASK is to attach labels. Do NOT rewrite, correct, solve or summarise any question, and do NOT return any question text.

For each question return:
- "id": copy it exactly as given.
- "subject": the single best-fitting subject, chosen from the list below.
- "topic": the single best-fitting topic, chosen from the topics listed under that subject. Use "Other" only if nothing fits.
- "difficulty": an integer from 1 to 5.

Difficulty rubric (judge how hard it is for a well-prepared GATE DA candidate; the marks value is a hint, not a rule):
1 = direct recall or a single formula/definition
2 = one-step application
3 = multi-step reasoning or a moderate calculation
4 = combines several concepts or needs a long/tricky calculation
5 = among the hardest: deep multi-concept reasoning, easy to get wrong

Allowed subjects and topics:
${taxonomyText}

The text may contain extraction noise from a PDF (flattened maths, odd spacing). Label based on the most likely intended meaning.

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
    },
    required: ["id", "subject", "topic", "difficulty"],
    propertyOrdering: ["id", "subject", "topic", "difficulty"],
  },
};

async function callGemini(prompt: string, apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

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
          contents: [{ parts: [{ text: prompt }] }],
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

  const sentIds = new Set(input.map((q) => q.id));

  try {
    const raw = await callGemini(buildPrompt(input), apiKey);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Unexpected response shape.");

    const results: Label[] = [];
    const seen = new Set<string>();

    for (const item of parsed) {
      if (!item || typeof item.id !== "string") continue;
      if (!sentIds.has(item.id) || seen.has(item.id)) continue; // ignore invented/duplicate ids
      if (!ALL_SUBJECTS.includes(item.subject)) continue;

      const topic = TAXONOMY[item.subject].includes(item.topic) ? item.topic : "Other";
      const d = Math.round(Number(item.difficulty));
      const difficulty = Number.isFinite(d) ? Math.min(5, Math.max(1, d)) : 3;

      seen.add(item.id);
      results.push({ id: item.id, subject: item.subject, topic, difficulty });
    }

    const failed = [...sentIds].filter((id) => !seen.has(id));
    return res.status(200).json({ results, failed });
  } catch (err: any) {
    console.error("categorize failed:", err?.message);
    return res.status(502).json({ error: "Categorization failed. Please retry." });
  }
}
