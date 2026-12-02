# GATE DA Master Question Bank

A study and typesetting app for the **GATE Data Science & Artificial Intelligence (DA)** exam. Practice questions interactively, simulate papers, import **real previous-year questions from PDFs**, and print textbook-style booklets with answer keys.

Built with React, TypeScript, Vite, Tailwind CSS and KaTeX, with one small serverless function that uses Gemini for labelling.

---

## Features

### Practice & Study
- Questions organised into 8 syllabus volumes (General Aptitude, Probability & Statistics, Linear Algebra, Calculus & Optimization, Programming/DSA, DBMS, Machine Learning, AI)
- Filter by paper, volume, topic, year, difficulty (1-5 stars) or keyword
- MCQ / MSQ / NAT questions with instant feedback and LaTeX-rendered solutions
- Session score tracker

### Import PDFs (previous-year questions)
- Upload one or more PYQ PDFs; questions are extracted **in your browser** with pdf.js
- Questions are kept exactly as written. **Gemini only assigns labels**: subject, topic and a 1-5 difficulty. It is never asked to rewrite, solve or return question text
- Review everything before saving: edit text, fix any label, set marks, add the correct answer
- Imported questions appear under **Paper Mode -> Imported PYQs** and work with the filters, practice mode and print mode
- Stored in your browser (localStorage); **Export JSON** to back up or commit them

### 36 Papers Simulator
- Mock tests with a question navigator, scoring and explanations
- Syllabus weightage chart per paper

### Textbook Print Mode
- Custom booklets or chapter-wise volumes with per-chapter quotas
- Font size, NAT rough-work space, year/marks/difficulty toggles, detailed answer key
- Vector-sharp **Print -> Save as PDF** (typesetting is done locally; no AI is involved, so question text is never altered)

---

## How PDF import works

```
PDF(s) ──pdf.js (browser)──▶ text lines ──parser──▶ draft questions
                                                         │
                         POST /api/categorize  ◀─────────┘  (id + text, 20 per request)
                                │
                         Gemini (structured JSON, temperature 0)
                                │
                  { id, subject, topic, difficulty }  ──▶ merged onto the drafts
                                                         │
                                          you review/edit ──▶ Add to bank
```

- **Parsing** detects `Q.n` numbering (must be sequential), "carry one/two mark(s) each" section headers, `(A)-(D)` options, and removes repeated headers/footers/page numbers. MCQ / MSQ / NAT is inferred from the options and the phrase "one or more".
- **Labelling** uses a fixed taxonomy (`src/lib/taxonomy.ts`, mirrored in `api/categorize.ts`). The model's output is constrained to those values, and the server drops anything unexpected, so a bad response can't create new subjects or touch question text.
- **Limits:** text-based PDFs only (scanned PDFs need OCR first). Equations come through as plain text and diagrams are not captured, so check maths-heavy questions in the review list. Official answer keys are separate documents, so answers are optional per question.

---

## Getting Started

**Prerequisites:** Node.js 18+ and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/mexanik619/GATE-DA.git
cd GATE-DA
npm install
cp .env.example .env.local      # then put your GEMINI_API_KEY in it
```

Run the UI only (everything except Gemini categorization):

```bash
npm run dev          # http://localhost:5173
```

Run the UI **and** the `/api` function together:

```bash
npx vercel dev
```

| Command | What it does |
|---------|--------------|
| `npm run dev` | Vite dev server (no `/api`) |
| `npx vercel dev` | Vite + serverless functions locally |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Type-check (`tsc --noEmit`) |

---

## Project Structure

```
GATE-DA/
├── api/
│   └── categorize.ts         # Vercel function: Gemini labels only
├── src/
│   ├── App.tsx               # Tabs, filters, practice mode, print layout
│   ├── components/
│   │   ├── PdfImporter.tsx       # Upload -> extract -> categorize -> review
│   │   ├── PapersSimulator.tsx
│   │   ├── PrintControls.tsx
│   │   ├── MathRenderer.tsx
│   │   ├── QuestionDiagram.tsx
│   │   └── StatsDashboard.tsx
│   ├── lib/
│   │   ├── pdfExtract.ts         # pdf.js loading
│   │   ├── pdfParse.ts           # lines -> questions (pure, testable)
│   │   ├── taxonomy.ts           # subjects & topics
│   │   └── importedStore.ts      # localStorage persistence
│   └── data/
│       ├── questions.ts
│       └── papers.ts
├── scripts/                  # One-off dataset tooling (not part of the app)
├── index.html
├── vite.config.ts
└── package.json
```

### Question format

```ts
{
  id: string;  year: string;  qNo: string;
  type: "MCQ" | "MSQ" | "NAT";  marks: number;  difficulty: number; // 1-5
  subject: string;   // e.g. "Volume III — Linear Algebra"
  topic: string;  subtopic: string;
  questionText: string;                          // supports LaTeX: $x^2$, $$...$$
  options?: { label: string; text: string }[];
  correctAnswer: string;  solutionDerivation: string;
  diagramType?: string;
}
```

---

## Deploying to Vercel

1. Push the repo to GitHub and import it in Vercel (preset **Vite**, build `npm run build`, output `dist`).
2. Add the environment variable **`GEMINI_API_KEY`** (optionally `GEMINI_MODEL`) under *Project Settings -> Environment Variables*.
3. Deploy. Vercel serves the static site and turns `api/categorize.ts` into a serverless function automatically.

> `/api/categorize` is public and uses your API key. Before sharing the site widely, add rate limiting or an access check, and set a spending cap on the key.

---

## Printing Tips

1. Open **Textbook Print Mode**, choose questions and settings.
2. Click **Print / Save as PDF** and choose **Save as PDF** as the destination.
3. Enable **Background graphics** under *More settings*.

Printing is blocked inside embedded iframes, so open the app in its own tab.

---

## Note on the built-in question bank

The "36 historic papers" in the Papers Simulator are **generated variants** assembled from a smaller base set of questions (`getQuestionsForPaper` in `src/data/questions.ts`), not scans of the official papers. Use **Import PDFs** for genuine previous-year questions.

## Disclaimer

An unofficial study aid, not affiliated with the GATE organising institutes. Verify answers against official papers and answer keys.

## License

Add a license of your choice (e.g. MIT) as a `LICENSE` file.
