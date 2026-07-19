import * as fs from "fs";
import fetch from "node-fetch";
import { generalAptitudeQuestions, Question } from "./src/data/questions";

// Helper for waiting/sleep
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function cleanJsonString(jsonText: string): string {
  let cleaned = jsonText.trim();
  
  // Clean markdown wraps if any
  if (cleaned.startsWith("```json")) cleaned = cleaned.substring(7);
  if (cleaned.startsWith("```")) cleaned = cleaned.substring(3);
  if (cleaned.endsWith("```")) cleaned = cleaned.substring(0, cleaned.length - 3);
  cleaned = cleaned.trim();

  // Replace double backslashes with a placeholder so we don't double-escape them
  cleaned = cleaned.replace(/\\\\/g, "___DBL_BS___");
  
  // Replace single backslashes followed by any letter (LaTeX commands like \frac, \alpha) with double backslashes
  cleaned = cleaned.replace(/\\([a-zA-Z])/g, '\\\\$1');
  
  // Restore double backslashes
  cleaned = cleaned.replace(/___DBL_BS___/g, "\\\\");
  
  return cleaned;
}

async function fetchBatch(apiKey: string, subject: string, subtopics: string[], count: number, batchNum: number): Promise<Question[]> {
  const prompt = `
You are an expert textbook designer and elite instructor for the GATE Data Science & Artificial Intelligence (DA) exam.
Your task is to generate exactly ${count} completely NEW, unique, mathematically rigorous, and challenging exam questions for the GATE Data Science & AI (DA) syllabus.

These questions must cover the core engineering concepts and must be styled with precise inline LaTeX ($...$) and block LaTeX ($$...$$) for all formulas, matrices, bounds, and values.

The questions MUST belong to the following subject:
- "${subject}"

Here is a list of subtopics for this subject. Please distribute the questions across these subtopics to ensure high syllabus coverage:
${subtopics.map(s => `  - "${s}"`).join("\n")}

CRITICAL REQUIREMENT: Do NOT repeat or duplicate any existing questions in terms of text, numbers, or topics. They must be entirely fresh and cover different, advanced topics representing IISc and IIT standards of the GATE exam.

Here is the TypeScript interface for a Question:
\`\`\`typescript
interface Question {
  id: string; // Unique alphanumeric identifier, e.g. "da-${batchNum}-q1", "la-${batchNum}-q5"
  year: string; // "2025" or "2024"
  qNo: string; // "Q1", "Q2", etc.
  type: "MCQ" | "MSQ" | "NAT";
  marks: number; // 1 or 2
  difficulty: number; // 1 to 5 stars
  topic: string; // High-level topic, e.g., "Probability", "Linear Algebra", "Calculus", "Algorithms", "Databases", "Machine Learning", "AI"
  subject: string; // MUST be exactly: "${subject}"
  subtopic: string; // Specific subtopic name from the list above
  questionText: string; // Rich text with LaTeX formulas. Make sure equations are beautifully typeset.
  options?: {
    label: string; // "A" | "B" | "C" | "D"
    text: string; // Text containing LaTeX formulas
  }[];
  correctAnswer: string; // Option letter "A", "B", "C", "D" for MCQ/MSQ, or a numerical value like "0.5" or "12" for NAT
  solutionDerivation: string; // Rigorous, step-by-step LaTeX proof or calculation
  diagramType?: "venn" | "normal_dist" | "vector_projection" | "optimization_curve" | "bst" | "er_diagram" | "svm_margin" | "alpha_beta";
}
\`\`\`

Types of questions to generate:
- MCQ: Multiple Choice Questions (exactly one correct option)
- MSQ: Multiple Select Questions (one or more correct options, list them like "A, B" or "A, C, D" in correctAnswer)
- NAT: Numerical Answer Type (correctAnswer should be a numerical value, e.g., "0.5" or "-3" or "24")

For each question:
1. Provide highly detailed KaTeX/LaTeX formatted derivations and mathematical proofs for the solution.
2. Ensure there are 4 options for MCQ and MSQ.
3. Keep the math extremely rigorous, representing IISc and IIT standards of GATE.

Output format requirement:
Return ONLY a valid JSON array of Question objects. Do NOT wrap the JSON in markdown formatting blocks (no \`\`\`json or \`\`\`). Start directly with "[" and end with "]".
`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`;
  
  let attempts = 3;
  while (attempts > 0) {
    try {
      console.log(`Sending batch ${batchNum} for Subject: "${subject}" (${count} questions)...`);
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json"
          }
        }),
      });

      if (response.status === 429) {
        console.warn(`Rate limited (429). Waiting 35s before retry...`);
        await delay(35000);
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
      console.log(`Batch ${batchNum} successfully received ${questions.length} questions.`);
      return questions;
    } catch (err: any) {
      console.error(`Error in batch ${batchNum}:`, err.message);
      attempts--;
      if (attempts > 0) {
        console.log("Retrying in 10 seconds...");
        await delay(10000);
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

  console.log("Analyzing existing questions database...");
  console.log(`Current questions count: ${generalAptitudeQuestions.length}`);

  const subjectsConfig = [
    {
      subject: "Volume II — Probability & Statistics",
      count: 5,
      subtopics: [
        "Joint and conditional probability, Bayes theorem",
        "Expectation, variance, covariance, correlation",
        "Discrete distributions (Binomial, Poisson)",
        "Continuous distributions (Normal, Exponential)",
        "Central Limit Theorem and sampling distributions",
        "Maximum Likelihood Estimation (MLE)",
        "Confidence intervals and hypothesis testing (t-test, z-test, chi-square)"
      ]
    },
    {
      subject: "Volume III — Linear Algebra",
      count: 5,
      subtopics: [
        "Systems of linear equations, Gauss elimination",
        "Vector spaces, linear independence, basis, dimension",
        "Linear transformations, kernel, range",
        "Eigenvalues, eigenvectors, characteristic polynomial",
        "Diagonalization, symmetric matrices",
        "Inner product spaces, Gram-Schmidt, QR decomposition",
        "Singular Value Decomposition (SVD)"
      ]
    },
    {
      subject: "Volume IV — Calculus & Optimization",
      count: 5,
      subtopics: [
        "Limits, continuity, differentiability, Mean Value Theorems",
        "Single variable calculus, maxima, minima, Taylor series",
        "Multivariable calculus, partial derivatives, gradient, Hessian",
        "Unconstrained optimization, first & second order conditions",
        "Constrained optimization, Lagrange multipliers, KKT conditions"
      ]
    },
    {
      subject: "Volume V — Programming, Data Structures & Algorithms",
      count: 5,
      subtopics: [
        "Asymptotic analysis (Big-O, Master Theorem)",
        "Basic structures (Arrays, Linked Lists, Stacks, Queues)",
        "Trees, BST, Heaps, Graph representation",
        "Sorting algorithms (Quick, Merge, Heap, Insertion)",
        "Dynamic programming, Greedy algorithms",
        "Graph traversals (BFS, DFS, Dijkstra, Kruskal)"
      ]
    },
    {
      subject: "Volume VI — Database Management Systems",
      count: 4,
      subtopics: [
        "ER models, Relational algebra, Tuple calculus",
        "Functional dependencies and Normalization (1NF to BCNF)",
        "SQL queries with joins, aggregates, nested subqueries",
        "Transactions, ACID properties, serializability",
        "Indexing structures: B-trees and B+ trees"
      ]
    },
    {
      subject: "Volume VII — Machine Learning",
      count: 5,
      subtopics: [
        "Linear & Logistic regression, Regularization (Ridge, Lasso)",
        "Decision trees, Random forests, Naive Bayes",
        "Support Vector Machines (SVM) and Kernels",
        "Clustering: K-means, Hierarchical, DBSCAN",
        "PCA for dimensionality reduction",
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
        "Propositional and First-Order logic, inference",
        "Bayesian networks and d-separation",
        "Markov Decision Processes, Q-learning, Bellman equation"
      ]
    },
    {
      subject: "Volume I — General Aptitude",
      count: 4,
      subtopics: [
        "Quantitative Aptitude (Permutations, Combinations, logarithms)",
        "Analytical Aptitude (Logical puzzles, deductions)",
        "Verbal Aptitude (Grammar, sentence completion)",
        "Spatial Aptitude (Rotation, assembly)"
      ]
    }
  ];

  const allNewQuestions: Question[] = [];

  console.log("Beginning remote question extraction from Gemini API...");
  let batchIndex = 1;
  for (const config of subjectsConfig) {
    try {
      const qs = await fetchBatch(apiKey, config.subject, config.subtopics, config.count, batchIndex);
      allNewQuestions.push(...qs);
      batchIndex++;
      console.log(`Cooldown delay of 15 seconds to respect rate limits...`);
      await delay(15000); // Cooldown delay to respect rate limits
    } catch (err: any) {
      console.error(`Skipping subject "${config.subject}" due to error:`, err.message);
    }
  }

  console.log(`Total new questions collected: ${allNewQuestions.length}`);

  if (allNewQuestions.length === 0) {
    console.error("No questions were fetched from the API. Aborting merge.");
    process.exit(1);
  }

  // Backup existing questions file
  fs.copyFileSync("./src/data/questions.ts", "./src/data/questions.ts.bak");
  console.log("Backup of questions.ts created at questions.ts.bak");

  // Verify uniqueness of new questions and merge
  const mergedList = [...generalAptitudeQuestions];
  let addedCount = 0;

  for (const q of allNewQuestions) {
    // Generate a secure unique ID to avoid any conflict
    q.id = `ext-${Math.random().toString(36).substring(2, 8)}-${q.id}`;
    
    const isDuplicate = mergedList.some(
      existing => existing.questionText.trim().toLowerCase() === q.questionText.trim().toLowerCase()
    );

    if (!isDuplicate) {
      mergedList.push(q);
      addedCount++;
    } else {
      console.warn(`Skipping duplicate question content.`);
    }
  }

  console.log(`Merged ${addedCount} completely unique questions.`);
  console.log(`New total questions count: ${mergedList.length}`);

  // Read and update the file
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
