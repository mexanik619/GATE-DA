import * as fs from "fs";
import fetch from "node-fetch";
import { generalAptitudeQuestions, Question } from "./src/data/questions";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function cleanJsonString(jsonText: string): string {
  let cleaned = jsonText.trim();
  
  if (cleaned.startsWith("```json")) cleaned = cleaned.substring(7);
  if (cleaned.startsWith("```")) cleaned = cleaned.substring(3);
  if (cleaned.endsWith("```")) cleaned = cleaned.substring(0, cleaned.length - 3);
  cleaned = cleaned.trim();

  cleaned = cleaned.replace(/\\\\/g, "___DBL_BS___");
  cleaned = cleaned.replace(/\\([a-zA-Z])/g, '\\\\$1');
  cleaned = cleaned.replace(/___DBL_BS___/g, "\\\\");
  
  return cleaned;
}

async function fetchQuestionsForSubject(apiKey: string, subject: string, subtopics: string[], count: number): Promise<Question[]> {
  const prompt = `
You are an elite instructor and textbook designer for the GATE Data Science & Artificial Intelligence (DA) exam.
Generate exactly ${count} completely NEW, unique, mathematically rigorous exam questions for the GATE Data Science & AI (DA) syllabus.

These questions must cover core advanced engineering concepts and use precise inline LaTeX ($...$) and block LaTeX ($$...$$) for all formulas, matrices, probabilities, bounds, and equations.

Subject: "${subject}"
Allowed Subtopics (distribute across these):
${subtopics.map(s => `  - "${s}"`).join("\n")}

CRITICAL REQUIREMENT: Do NOT repeat or duplicate existing questions in text, math values, or topics. The questions must represent the high standard of IISc / IITs.

Here is the TypeScript interface:
\`\`\`typescript
interface Question {
  id: string; // alphanumeric identifier like "da-targeted-q1", "la-targeted-q2"
  year: string; // "2025" or "2024"
  qNo: string; // "Q1", "Q2", etc.
  type: "MCQ" | "MSQ" | "NAT";
  marks: number; // 1 or 2
  difficulty: number; // 1 to 5 stars
  topic: string; // "Probability", "Linear Algebra", "Calculus", "Algorithms", "Databases", "Machine Learning", "AI"
  subject: string; // MUST be exactly: "${subject}"
  subtopic: string; // Subtopic name from the list above
  questionText: string; // Rich text with LaTeX formulas
  options?: {
    label: string; // "A" | "B" | "C" | "D"
    text: string; // Text containing LaTeX formulas
  }[];
  correctAnswer: string; // Option letter "A", "B", "C", "D" for MCQ/MSQ, or a numerical value like "0.5" or "12" for NAT
  solutionDerivation: string; // Step-by-step LaTeX proof or calculation
  diagramType?: "venn" | "normal_dist" | "vector_projection" | "optimization_curve" | "bst" | "er_diagram" | "svm_margin" | "alpha_beta";
}
\`\`\`

For each question:
1. Provide a highly rigorous, step-by-step math derivation/proof in solutionDerivation.
2. If type is MCQ or MSQ, provide exactly 4 options.
3. If type is NAT, correctAnswer must be a plain numerical value (e.g. "0.25" or "14").

Return ONLY a valid JSON array of Question objects. Do NOT wrap the JSON in markdown blocks (no \`\`\`json). Start with "[" and end with "]".
`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`;
  
  let attempts = 5;
  let backoffMs = 15000;
  while (attempts > 0) {
    try {
      console.log(`Sending API request for "${subject}" (${count} questions)...`);
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: "application/json"
          }
        }),
      });

      if (response.status === 429) {
        console.warn(`Gemini API returned 429 (Rate Limit Exceeded). Sleeping for 65 seconds to allow the 1-minute free tier quota window to reset...`);
        await delay(65000);
        attempts--;
        continue;
      }

      if (response.status === 503) {
        console.warn(`Gemini API returned 503 (Service Unavailable). Sleeping for 25 seconds before retrying...`);
        await delay(25000);
        attempts--;
        continue;
      }

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Gemini API Error (HTTP ${response.status}): ${errText}`);
      }

      const data = await response.json() as any;
      let jsonText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      jsonText = jsonText.trim();

      const cleanedJson = cleanJsonString(jsonText);
      const questions = JSON.parse(cleanedJson) as Question[];
      console.log(`Successfully received ${questions.length} questions for "${subject}".`);
      return questions;
    } catch (err: any) {
      console.error(`Error fetching questions for "${subject}":`, err.message);
      attempts--;
      if (attempts > 0) {
        console.log(`Retrying in ${backoffMs / 1000}s due to error...`);
        await delay(backoffMs);
        backoffMs *= 2;
      } else {
        throw err;
      }
    }
  }
  return [];
}

async function run() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not configured in the environment.");
    process.exit(1);
  }

  const targetedSubjects = [
    {
      subject: "Volume III — Linear Algebra",
      count: 5,
      subtopics: [
        "Eigenvalues, eigenvectors, characteristic polynomial",
        "Diagonalization, symmetric matrices",
        "Singular Value Decomposition (SVD)",
        "Vector spaces, basis, dimension, linear independence"
      ]
    },
    {
      subject: "Volume IV — Calculus & Optimization",
      count: 5,
      subtopics: [
        "Multivariable calculus, partial derivatives, gradient, Hessian",
        "Constrained optimization, Lagrange multipliers, KKT conditions",
        "Unconstrained optimization, first & second order conditions"
      ]
    },
    {
      subject: "Volume V — Programming, Data Structures & Algorithms",
      count: 5,
      subtopics: [
        "Asymptotic analysis (Big-O, Master Theorem)",
        "Dynamic programming, Greedy algorithms",
        "Graph traversals (BFS, DFS, Dijkstra, Kruskal)"
      ]
    },
    {
      subject: "Volume VI — Database Management Systems",
      count: 5,
      subtopics: [
        "Functional dependencies and Normalization (1NF to BCNF)",
        "Transactions, ACID properties, serializability",
        "Indexing structures: B-trees and B+ trees"
      ]
    },
    {
      subject: "Volume VII — Machine Learning",
      count: 5,
      subtopics: [
        "Support Vector Machines (SVM) and Kernels",
        "Neural networks, backpropagation, and loss functions",
        "Evaluation metrics: Bias-Variance tradeoff, ROC-AUC"
      ]
    },
    {
      subject: "Volume VIII — Artificial Intelligence",
      count: 5,
      subtopics: [
        "Search: BFS, DFS, UCS, A* search",
        "Adversarial search: Minimax, Alpha-Beta pruning",
        "Bayesian networks and d-separation",
        "Markov Decision Processes, Q-learning, Bellman equation"
      ]
    }
  ];

  const allNewQuestions: Question[] = [];

  for (const config of targetedSubjects) {
    try {
      const questions = await fetchQuestionsForSubject(apiKey, config.subject, config.subtopics, config.count);
      allNewQuestions.push(...questions);
      console.log("Cooldown delay of 20 seconds to prevent hitting Gemini API rate limits...");
      await delay(20000);
    } catch (err: any) {
      console.error(`Continuing and skipping "${config.subject}" due to failure.`);
    }
  }

  console.log(`\nAll API calls finished. Total collected questions: ${allNewQuestions.length}`);

  if (allNewQuestions.length === 0) {
    console.error("No questions were fetched. Exiting.");
    process.exit(1);
  }

  // Backup
  fs.copyFileSync("./src/data/questions.ts", "./src/data/questions.ts.bak_targeted");
  console.log("Backup of questions.ts created at questions.ts.bak_targeted");

  const mergedList = [...generalAptitudeQuestions];
  let addedCount = 0;

  for (const q of allNewQuestions) {
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    q.id = `ext-${randomSuffix}-${q.id}`;

    const isDuplicate = mergedList.some(
      existing => existing.questionText.trim().toLowerCase() === q.questionText.trim().toLowerCase()
    );

    if (!isDuplicate) {
      mergedList.push(q);
      addedCount++;
    } else {
      console.log(`Skipping duplicate question content.`);
    }
  }

  console.log(`Merging ${addedCount} completely unique questions.`);
  console.log(`New total questions count: ${mergedList.length}`);

  // Write updated list
  const originalFileContent = fs.readFileSync("./src/data/questions.ts", "utf-8");
  const startIndex = originalFileContent.indexOf("export const generalAptitudeQuestions: Question[] = [");
  const endIndex = originalFileContent.indexOf("];\n\nexport function parameterizeQuestion");

  if (startIndex === -1 || endIndex === -1) {
    console.error("Could not find the target array boundaries in src/data/questions.ts");
    process.exit(1);
  }

  const beforeArray = originalFileContent.substring(0, startIndex);
  const afterArray = originalFileContent.substring(endIndex + 2);

  const newArrayString = `export const generalAptitudeQuestions: Question[] = ${JSON.stringify(mergedList, null, 2)};`;
  const updatedContent = beforeArray + newArrayString + afterArray;

  fs.writeFileSync("./src/data/questions.ts", updatedContent, "utf-8");
  console.log("Successfully wrote updated questions to src/data/questions.ts!");
}

run();
