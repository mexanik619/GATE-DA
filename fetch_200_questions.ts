import * as fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { generalAptitudeQuestions, Question } from "./src/data/questions";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function cleanJsonString(jsonText: string): string {
  let cleaned = jsonText.trim();
  
  if (cleaned.startsWith("```json")) cleaned = cleaned.substring(7);
  if (cleaned.startsWith("```")) cleaned = cleaned.substring(3);
  if (cleaned.endsWith("```")) cleaned = cleaned.substring(0, cleaned.length - 3);
  cleaned = cleaned.trim();
  
  // Robust self-healing parser for unescaped LaTeX backslashes inside JSON strings
  try {
    // 1. Temporarily replace valid double-backslashes to avoid doubling them
    cleaned = cleaned.replace(/\\\\/g, "__DBL_BS__");
    // 2. Temporarily replace valid escaped double-quotes
    cleaned = cleaned.replace(/\\"/g, "__ESC_QT__");
    // 3. Any remaining single backslash is an unescaped LaTeX backslash. Double it.
    cleaned = cleaned.replace(/\\/g, "\\\\");
    // 4. Restore the placeholders
    cleaned = cleaned.replace(/__ESC_QT__/g, "\\\"");
    cleaned = cleaned.replace(/__DBL_BS__/g, "\\\\");
  } catch (e) {
    console.warn("Regex cleaning warning:", e);
  }
  
  return cleaned;
}

interface BatchConfig {
  subject: string;
  count: number;
  subtopics: string[];
  batchNo: number;
}

const batches: BatchConfig[] = [
  // Volume IV — Calculus & Optimization (25 questions total)
  {
    subject: "Volume IV — Calculus & Optimization",
    count: 13,
    batchNo: 1,
    subtopics: [
      "Limits, Continuity, Differentiability",
      "Mean Value Theorems & Taylor's Theorem"
    ]
  },
  {
    subject: "Volume IV — Calculus & Optimization",
    count: 12,
    batchNo: 2,
    subtopics: [
      "Partial Derivatives, Gradient, Hessian",
      "Unconstrained Optimization (1st/2nd order conditions)",
      "Constrained Optimization (Lagrange, KKT)"
    ]
  },
  // Volume V — Programming, Data Structures & Algorithms (25 questions total)
  {
    subject: "Volume V — Programming, Data Structures & Algorithms",
    count: 13,
    batchNo: 1,
    subtopics: [
      "Programming in Python (Lists, Dictionaries, Recursion)",
      "Stacks, Queues, Linked Lists, Trees & Heaps"
    ]
  },
  {
    subject: "Volume V — Programming, Data Structures & Algorithms",
    count: 12,
    batchNo: 2,
    subtopics: [
      "Asymptotic Analysis (Big-O, Master Theorem)",
      "Searching & Sorting Algorithms",
      "Greedy, Dynamic Programming & Graph Algorithms"
    ]
  },
  // Volume VI — Database Management Systems (25 questions total)
  {
    subject: "Volume VI — Database Management Systems",
    count: 13,
    batchNo: 1,
    subtopics: [
      "ER Model & Relational Database Schema",
      "Relational Algebra & SQL Queries"
    ]
  },
  {
    subject: "Volume VI — Database Management Systems",
    count: 12,
    batchNo: 2,
    subtopics: [
      "Functional Dependencies & Normalization (1NF to BCNF)",
      "Query Processing & Transaction ACID",
      "Concurrency Control & Serializability"
    ]
  },
  // Volume VII — Machine Learning (25 questions total)
  {
    subject: "Volume VII — Machine Learning",
    count: 13,
    batchNo: 1,
    subtopics: [
      "Supervised Learning: Linear/Logistic Regression, Naive Bayes",
      "Support Vector Machines (SVM) & Kernels",
      "Decision Trees & Ensemble Methods"
    ]
  },
  {
    subject: "Volume VII — Machine Learning",
    count: 12,
    batchNo: 2,
    subtopics: [
      "Clustering (K-Means, Hierarchical) & PCA",
      "Neural Networks & Backpropagation"
    ]
  },
  // Volume VIII — Artificial Intelligence (25 questions total)
  {
    subject: "Volume VIII — Artificial Intelligence",
    count: 13,
    batchNo: 1,
    subtopics: [
      "State Space Search: BFS, DFS, UCS, A*",
      "Adversarial Search: Minimax & Alpha-Beta Pruning"
    ]
  },
  {
    subject: "Volume VIII — Artificial Intelligence",
    count: 12,
    batchNo: 2,
    subtopics: [
      "Bayesian Networks & d-separation",
      "Markov Decision Processes & Bellman Equation",
      "Reinforcement Learning (Q-learning)"
    ]
  }
];

async function fetchBatch(ai: GoogleGenAI, config: BatchConfig): Promise<Question[]> {
  const prompt = `
You are an elite textbook designer and an expert instructor for the GATE Data Science & Artificial Intelligence (DA) exam.
Generate exactly ${config.count} completely NEW, unique, mathematically rigorous exam-level questions for the GATE syllabus.
These questions should represent actual or high-quality representative exam questions from papers such as GATE DA, CS, MA, EC, or math-oriented entrance exams.
They must be print-ready, beautifully typeset, and extremely professional.

Subject: "${config.subject}"
Subtopics to cover:
${config.subtopics.map(s => `  - "${s}"`).join("\n")}

You MUST follow these strict formatting guidelines:
1. Tag each question type as MCQs, MSQs, or NATs.
2. For MCQs and MSQs, provide exactly 4 options.
3. For NATs, correctAnswer must be a clean, exact numeric string (e.g. "15", "0.5", "0.125").
4. Wrap ALL math, equations, matrices, variables, intervals, sets, and formulas in standard LaTeX: $...$ for inline formulas and $$...$$ for block formulas.
5. Provide extremely detailed, step-by-step rigorous analytical solutions/derivations in the solutionDerivation field.

TypeScript interface format to output:
interface Question {
  id: string; // alphanumeric identifier like "da-b1-q1", "la-b2-q2" (make it unique)
  year: string; // Year of the exam or "2024" / "2025" / "2023" / "2022" / "2021" / "2020"
  qNo: string; // e.g. "Q1", "Q12"
  type: "MCQ" | "MSQ" | "NAT";
  marks: number; // 1 or 2 marks
  difficulty: number; // 1 to 5 stars
  topic: string; // "Probability", "Linear Algebra", "Calculus", "Algorithms", "Databases", "Machine Learning", "AI" or "General Aptitude"
  subject: string; // MUST be exactly: "${config.subject}"
  subtopic: string; // Subtopic name
  questionText: string; // Formatted with LaTeX
  options?: {
    label: "A" | "B" | "C" | "D";
    text: string; // Formatted with LaTeX
  }[];
  correctAnswer: string; // Option letter "A", "B", "C", "D" for MCQ/MSQ, or numerical string for NAT
  solutionDerivation: string; // Step-by-step mathematical proof/calculation
  diagramType?: "venn" | "normal_dist" | "vector_projection" | "optimization_curve" | "bst" | "er_diagram" | "svm_margin" | "alpha_beta";
}

Return ONLY a valid JSON array of Question objects. Do NOT wrap the JSON in markdown blocks (no \`\`\`json). Start with "[" and end with "]".
`;

  let attempts = 3;
  while (attempts > 0) {
    try {
      console.log(`Sending API request for ${config.subject} (Batch ${config.batchNo}) - ${config.count} questions...`);
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          temperature: 0.15,
          responseMimeType: "application/json"
        }
      });

      const jsonText = response.text || "";
      if (!jsonText.trim()) {
        throw new Error("Empty response from Gemini.");
      }

      const cleanedJson = cleanJsonString(jsonText);
      const questions = JSON.parse(cleanedJson) as Question[];
      console.log(`Successfully received ${questions.length} questions for ${config.subject} (Batch ${config.batchNo})`);
      return questions;
    } catch (err: any) {
      console.error(`Error on attempt ${4 - attempts} for ${config.subject} (Batch ${config.batchNo}):`, err.message);
      attempts--;
      if (attempts > 0) {
        console.log("Waiting 30 seconds before retrying...");
        await delay(30000);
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
    console.error("GEMINI_API_KEY is not configured.");
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });

  console.log("Starting retrieval of 200 high-quality questions across all 8 subjects...");

  // Backup
  fs.copyFileSync("./src/data/questions.ts", "./src/data/questions.ts.bak_batch_200");
  console.log("Backup of questions.ts created at questions.ts.bak_batch_200");

  let totalAdded = 0;

  for (const config of batches) {
    try {
      // Fetch batch questions
      const questions = await fetchBatch(ai, config);
      if (questions.length === 0) continue;

      // Read current state of file to get current list (we import dynamically or read and merge)
      const currentContent = fs.readFileSync("./src/data/questions.ts", "utf-8");
      
      // Locate current array
      const startIndex = currentContent.indexOf("export const generalAptitudeQuestions: Question[] = [");
      const endIndex = currentContent.indexOf("];\n\nexport function parameterizeQuestion");

      if (startIndex === -1 || endIndex === -1) {
        console.error("Could not locate the generalAptitudeQuestions array boundaries.");
        process.exit(1);
      }

      // Parse the array inside file
      const beforeArray = currentContent.substring(0, startIndex);
      const afterArray = currentContent.substring(endIndex + 2);
      const arrayText = currentContent.substring(startIndex + "export const generalAptitudeQuestions: Question[] = ".length, endIndex + 1);
      
      const existingList = JSON.parse(arrayText) as Question[];
      let batchAdded = 0;

      for (const q of questions) {
        // Build robust unique ID
        const randomSuffix = Math.random().toString(36).substring(2, 7);
        q.id = `real-${q.year}-${config.subject.toLowerCase().replace(/[^a-z0-9]/g, "")}-${randomSuffix}`;

        const isDuplicate = existingList.some(
          existing => existing.questionText.trim().toLowerCase() === q.questionText.trim().toLowerCase()
        );

        if (!isDuplicate) {
          existingList.push(q);
          batchAdded++;
          totalAdded++;
        }
      }

      console.log(`Merged ${batchAdded} unique questions from this batch.`);
      console.log(`Running total count: ${existingList.length} questions.`);

      // Write back to questions.ts
      const newArrayString = `export const generalAptitudeQuestions: Question[] = ${JSON.stringify(existingList, null, 2)};`;
      const updatedContent = beforeArray + newArrayString + afterArray;
      
      fs.writeFileSync("./src/data/questions.ts", updatedContent, "utf-8");
      console.log(`Incremental update successful for Batch ${config.batchNo} of ${config.subject}.`);

      console.log("Sleeping 20 seconds to comply with standard free tier API rate limits...");
      await delay(20000);
    } catch (err: any) {
      console.error(`Skipping batch due to error:`, err.message);
      console.log("Sleeping 45 seconds to reset limits and recover...");
      await delay(45000);
    }
  }

  console.log(`\n======================================================`);
  console.log(`Finished processing all batches!`);
  console.log(`Successfully added ${totalAdded} high-quality unique questions.`);
  console.log(`======================================================`);
}

run();
