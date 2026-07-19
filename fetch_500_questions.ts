import * as fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import { Question } from "./src/data/questions";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const LOG_FILE = "./fetch_500_progress.log";
try {
  fs.writeFileSync(LOG_FILE, "", "utf-8");
} catch (e) {}

function log(msg: string) {
  const timestamp = new Date().toISOString();
  const formatted = `[${timestamp}] ${msg}`;
  console.log(formatted);
  try {
    fs.appendFileSync(LOG_FILE, formatted + "\n", "utf-8");
  } catch (e) {}
}

function cleanJsonString(jsonText: string): string {
  let cleaned = jsonText.trim();
  if (cleaned.startsWith("```json")) cleaned = cleaned.substring(7);
  if (cleaned.startsWith("```")) cleaned = cleaned.substring(3);
  if (cleaned.endsWith("```")) cleaned = cleaned.substring(0, cleaned.length - 3);
  return cleaned.trim();
}

interface BatchConfig {
  subject: string;
  count: number;
  subtopics: string[];
  batchNo: number;
  sourcePaper: "CS" | "MA" | "ST";
}

const batches: BatchConfig[] = [
  // --- VOLUME I — GENERAL APTITUDE ---
  {
    subject: "Volume I — General Aptitude",
    count: 15,
    batchNo: 1,
    sourcePaper: "CS",
    subtopics: [
      "Spatial & Analytical Aptitude",
      "Syllogisms, Logic Puzzles & Venn Diagram Reasoning",
      "Data Interpretation (Bar charts, pie charts, line graphs)"
    ]
  },
  {
    subject: "Volume I — General Aptitude",
    count: 15,
    batchNo: 2,
    sourcePaper: "CS",
    subtopics: [
      "Quantitative Aptitude: Permutations, Combinations, Probability",
      "Ratio, Proportion, Percentage, Speed-Time-Distance, Work-Time",
      "Verbal Aptitude: Word analogies, sentence completion"
    ]
  },

  // --- VOLUME II — PROBABILITY & STATISTICS (ST & MA) ---
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 3,
    sourcePaper: "ST",
    subtopics: [
      "Random Variables & Joint Distribution Functions",
      "Marginal & Conditional Distributions, Independence",
      "Transformation of Random Variables"
    ]
  },
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 4,
    sourcePaper: "ST",
    subtopics: [
      "Mathematical Expectation & Properties",
      "Variance, Covariance, Correlation Coefficient",
      "Conditional Expectation & Conditional Variance"
    ]
  },
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 5,
    sourcePaper: "ST",
    subtopics: [
      "Point Estimation & Unbiasedness",
      "Consistency, Efficiency & Sufficiency",
      "Method of Moments & Maximum Likelihood Estimation (MLE)"
    ]
  },
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 6,
    sourcePaper: "ST",
    subtopics: [
      "Hypothesis Testing: Simple & Composite Hypotheses",
      "Type I & Type II Errors, Power Function",
      "Neyman-Pearson Lemma, Likelihood Ratio Tests"
    ]
  },
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 7,
    sourcePaper: "ST",
    subtopics: [
      "Markov Chains: Transition Probability Matrix, States Classification",
      "Stationary Distribution & Limiting Probabilities",
      "Simple Random Walks & Absorbing Barriers"
    ]
  },
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 8,
    sourcePaper: "ST",
    subtopics: [
      "Sampling Distributions: Chi-square, t & F distributions",
      "Order Statistics & their distributions",
      "Confidence Intervals for mean, variance, proportions"
    ]
  },
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 9,
    sourcePaper: "ST",
    subtopics: [
      "Multivariate Normal Distribution & Properties",
      "Simple, Partial & Multiple Correlation",
      "Simple Linear Regression & Analysis of Variance (ANOVA)"
    ]
  },
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 10,
    sourcePaper: "ST",
    subtopics: [
      "Bayes' Theorem & Prior/Posterior distributions",
      "Loss Functions, Risk Functions, minimax & Bayes estimators",
      "Conditional Probability in discrete & continuous settings"
    ]
  },
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 11,
    sourcePaper: "MA",
    subtopics: [
      "Markov's Inequality, Chebyshev's Inequality",
      "Chernoff Bounds, Weak & Strong Laws of Large Numbers",
      "Central Limit Theorem (CLT) for i.i.d random variables"
    ]
  },
  {
    subject: "Volume II — Probability & Statistics",
    count: 15,
    batchNo: 12,
    sourcePaper: "MA",
    subtopics: [
      "Standard Distributions: Binomial, Poisson, Geometric, Negative Binomial",
      "Continuous Distributions: Uniform, Exponential, Gamma, Beta, Normal",
      "Moment Generating Functions & Probability Generating Functions"
    ]
  },

  // --- VOLUME III — LINEAR ALGEBRA (MA) ---
  {
    subject: "Volume III — Linear Algebra",
    count: 15,
    batchNo: 13,
    sourcePaper: "MA",
    subtopics: [
      "Vector Spaces, Subspaces, Linear Span",
      "Linear Independence & Dependence, Bases, Dimension",
      "Quotient Spaces, Dual Spaces"
    ]
  },
  {
    subject: "Volume III — Linear Algebra",
    count: 15,
    batchNo: 14,
    sourcePaper: "MA",
    subtopics: [
      "Linear Transformations, Rank-Nullity Theorem",
      "Matrix Representation of Linear Transformations",
      "Systems of Linear Equations, Solvability Conditions"
    ]
  },
  {
    subject: "Volume III — Linear Algebra",
    count: 15,
    batchNo: 15,
    sourcePaper: "MA",
    subtopics: [
      "Eigenvalues, Eigenvectors, Characteristic Equation",
      "Cayley-Hamilton Theorem & applications",
      "Minimal Polynomials & Jordan Canonical Form"
    ]
  },
  {
    subject: "Volume III — Linear Algebra",
    count: 15,
    batchNo: 16,
    sourcePaper: "MA",
    subtopics: [
      "Diagonalizability of Linear Operators & Matrices",
      "Symmetric, Skew-Symmetric, Hermitian, Unitary Matrices",
      "Quadratic Forms, Definiteness, Signature & Rank"
    ]
  },
  {
    subject: "Volume III — Linear Algebra",
    count: 15,
    batchNo: 17,
    sourcePaper: "MA",
    subtopics: [
      "Matrix Decompositions: LU, Cholesky",
      "QR Decomposition, Singular Value Decomposition (SVD)",
      "Generalized Inverses & Pseudo-Inverse"
    ]
  },
  {
    subject: "Volume III — Linear Algebra",
    count: 15,
    batchNo: 18,
    sourcePaper: "MA",
    subtopics: [
      "Inner Product Spaces, Cauchy-Schwarz Inequality",
      "Orthonormal Bases, Gram-Schmidt Orthogonalization",
      "Orthogonal Projections & Best Approximation"
    ]
  },

  // --- VOLUME IV — CALCULUS & OPTIMIZATION (MA) ---
  {
    subject: "Volume IV — Calculus & Optimization",
    count: 15,
    batchNo: 19,
    sourcePaper: "MA",
    subtopics: [
      "Limits, Continuity, Uniform Continuity",
      "Differentiability of single variable functions",
      "L'Hopital's Rule, Intermediate Value Theorem"
    ]
  },
  {
    subject: "Volume IV — Calculus & Optimization",
    count: 15,
    batchNo: 20,
    sourcePaper: "MA",
    subtopics: [
      "Rolle's Theorem, Lagrange & Cauchy Mean Value Theorems",
      "Taylor's & Maclaurin's Theorems, Series expansions",
      "Convergence of Sequences & Series of real numbers"
    ]
  },
  {
    subject: "Volume IV — Calculus & Optimization",
    count: 15,
    batchNo: 21,
    sourcePaper: "MA",
    subtopics: [
      "Functions of several variables, Partial Derivatives",
      "Total Derivative, Jacobian, Chain Rule",
      "Directional Derivative, Gradient, Divergence, Curl"
    ]
  },
  {
    subject: "Volume IV — Calculus & Optimization",
    count: 15,
    batchNo: 22,
    sourcePaper: "MA",
    subtopics: [
      "Maxima, Minima, Saddle Points of multivariable functions",
      "Hessian Matrix & second order conditions",
      "Unconstrained Optimization algorithms (Gradient Descent)"
    ]
  },
  {
    subject: "Volume IV — Calculus & Optimization",
    count: 15,
    batchNo: 23,
    sourcePaper: "MA",
    subtopics: [
      "Constrained Optimization: Lagrange Multipliers method",
      "Kuhn-Tucker (KKT) Necessary & Sufficient Conditions",
      "Linear Programming: Simplex method, Duality theorem"
    ]
  },
  {
    subject: "Volume IV — Calculus & Optimization",
    count: 15,
    batchNo: 24,
    sourcePaper: "MA",
    subtopics: [
      "Riemann Integration, Fundamental Theorem of Calculus",
      "Double & Triple Integrals, Change of variables",
      "Calculation of Areas, Volumes & Arc Lengths"
    ]
  },

  // --- VOLUME V — PROGRAMMING, DATA STRUCTURES & ALGORITHMS (CS) ---
  {
    subject: "Volume V — Programming, Data Structures & Algorithms",
    count: 15,
    batchNo: 25,
    sourcePaper: "CS",
    subtopics: [
      "Programming in Python (Lists, Tuples, Dictionaries, Sets)",
      "Control Flow, Recursion, Parameter Passing",
      "Scope rules, File I/O, Python Class/Object syntax"
    ]
  },
  {
    subject: "Volume V — Programming, Data Structures & Algorithms",
    count: 15,
    batchNo: 26,
    sourcePaper: "CS",
    subtopics: [
      "Stacks, Queues, Linked Lists, Circular Queues",
      "Binary Trees, Binary Search Trees (BST) & operations",
      "Binary Heaps, Priority Queues, Balanced Trees (AVL, B-Trees)"
    ]
  },
  {
    subject: "Volume V — Programming, Data Structures & Algorithms",
    count: 15,
    batchNo: 27,
    sourcePaper: "CS",
    subtopics: [
      "Asymptotic Analysis (Big-O, Omega, Theta notations)",
      "Recurrence Relations, Master Theorem, recursion trees",
      "Space Complexity analysis of iterative & recursive programs"
    ]
  },
  {
    subject: "Volume V — Programming, Data Structures & Algorithms",
    count: 15,
    batchNo: 28,
    sourcePaper: "CS",
    subtopics: [
      "Divide and Conquer strategies",
      "Searching: Linear, Binary Search",
      "Sorting: Bubble, Selection, Insertion, Merge, Quick, Heap Sorts"
    ]
  },
  {
    subject: "Volume V — Programming, Data Structures & Algorithms",
    count: 15,
    batchNo: 29,
    sourcePaper: "CS",
    subtopics: [
      "Greedy Algorithms: Huffman coding, fractional knapsack",
      "Dynamic Programming: Matrix Chain, LCS, 0-1 Knapsack",
      "Graph Algorithms: BFS, DFS, Dijkstra, Prim, Kruskal, Floyd-Warshall"
    ]
  },
  {
    subject: "Volume V — Programming, Data Structures & Algorithms",
    count: 15,
    batchNo: 30,
    sourcePaper: "CS",
    subtopics: [
      "Hashing: Hash functions, collision resolution schemes",
      "Chaining vs. Open Addressing (Linear, Quadratic, Double Hashing)",
      "Worst case vs Average case query times in hash tables"
    ]
  },

  // --- VOLUME VI — DATABASE MANAGEMENT SYSTEMS (CS) ---
  {
    subject: "Volume VI — Database Management Systems",
    count: 15,
    batchNo: 31,
    sourcePaper: "CS",
    subtopics: [
      "Entity-Relationship (ER) model, Entities, Attributes, Relationships",
      "Mapping ER diagrams to Relational Schemas",
      "Keys: Candidate, Primary, Foreign, Super Keys, Integrity constraints"
    ]
  },
  {
    subject: "Volume VI — Database Management Systems",
    count: 15,
    batchNo: 32,
    sourcePaper: "CS",
    subtopics: [
      "Relational Algebra operators (Select, Project, Join, Division, Set ops)",
      "Tuple Relational Calculus (TRC)",
      "Domain Relational Calculus (DRC)"
    ]
  },
  {
    subject: "Volume VI — Database Management Systems",
    count: 15,
    batchNo: 33,
    sourcePaper: "CS",
    subtopics: [
      "SQL: DDL & DML statements",
      "Nested Subqueries, Correlated Subqueries, Exists/Not Exists",
      "Aggregation (Group By, Having) & Joins (Inner, Left, Right, Outer)"
    ]
  },
  {
    subject: "Volume VI — Database Management Systems",
    count: 15,
    batchNo: 34,
    sourcePaper: "CS",
    subtopics: [
      "Functional Dependencies & Attribute Closures",
      "Normalization: 1NF, 2NF, 3NF & Boyce-Codd Normal Form (BCNF)",
      "Dependency Preservation & Lossless Join Decompositions"
    ]
  },
  {
    subject: "Volume VI — Database Management Systems",
    count: 15,
    batchNo: 35,
    sourcePaper: "CS",
    subtopics: [
      "Transaction ACID properties",
      "Schedules: Conflict & View Serializability, Cascading rollbacks",
      "Concurrency Control: Two-Phase Locking (2PL), Timestamp ordering"
    ]
  },

  // --- VOLUME VIII — ARTIFICIAL INTELLIGENCE (CS) ---
  {
    subject: "Volume VIII — Artificial Intelligence",
    count: 15,
    batchNo: 36,
    sourcePaper: "CS",
    subtopics: [
      "State Space Search: Uninformed (BFS, DFS, Depth-limited, UCS)",
      "Heuristic Search: Greedy Best-First, A* Search & Admissibility",
      "Logic: Propositional Logic, Truth Tables, Entailment, Resolution"
    ]
  },
  {
    subject: "Volume VIII — Artificial Intelligence",
    count: 15,
    batchNo: 37,
    sourcePaper: "CS",
    subtopics: [
      "Adversarial Search: Minimax Algorithm, Game Trees",
      "Alpha-Beta Pruning, pruning conditions & efficiency",
      "Bayesian Networks, d-separation, Conditional Independence"
    ]
  }
];

// Define structured JSON Schema for @google/genai generateContent config
const questionSchema = {
  type: Type.OBJECT,
  properties: {
    year: { type: Type.STRING, description: "Year of the exam (e.g. 2024, 2023, 2022, 2021, 2020)" },
    qNo: { type: Type.STRING, description: "Numbered sequentially (e.g. Q1, Q2, etc.)" },
    type: { type: Type.STRING, enum: ["MCQ", "MSQ", "NAT"], description: "Type of question" },
    marks: { type: Type.INTEGER, description: "1 or 2" },
    difficulty: { type: Type.INTEGER, description: "1 to 5 (stars/level)" },
    topic: { type: Type.STRING, description: "The core topic name" },
    subject: { type: Type.STRING, description: "Must be exactly the subject/volume requested" },
    subtopic: { type: Type.STRING, description: "Specific subtopic name" },
    questionText: { type: Type.STRING, description: "The full question text. Wrap all math, equations, matrices, variables, intervals, sets, and formulas in standard LaTeX: $...$ for inline formulas and $$...$$ for block formulas." },
    options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING, enum: ["A", "B", "C", "D"] },
          text: { type: Type.STRING, description: "Option text with LaTeX math wrapped in $...$ if needed" }
        },
        required: ["label", "text"]
      }
    },
    correctAnswer: { type: Type.STRING, description: "Option letter A, B, C, D for MCQ, multiple letters (e.g., AB, ACD) for MSQ, or clean exact numeric string for NAT (e.g., 15, 0.5, 0.125)" },
    solutionDerivation: { type: Type.STRING, description: "Extremely detailed, rigorous mathematical derivation/solution explaining the steps with LaTeX equations." },
    diagramType: { type: Type.STRING, enum: ["venn", "normal_dist", "vector_projection", "optimization_curve", "bst", "er_diagram", "svm_margin", "alpha_beta"], description: "Optional diagram identifier if applicable" }
  },
  required: [
    "year", "qNo", "type", "marks", "difficulty", "topic", "subject", "subtopic", "questionText", "correctAnswer", "solutionDerivation"
  ]
};

const batchSchema = {
  type: Type.ARRAY,
  items: questionSchema,
  description: "An array of generated questions matching the config"
};

async function fetchBatch(ai: GoogleGenAI, config: BatchConfig): Promise<Question[]> {
  const prompt = `
You are an elite textbook designer and an expert instructor for the GATE Data Science & Artificial Intelligence (DA) exam.
Generate exactly ${config.count} completely NEW, unique, mathematically rigorous exam-level questions inspired by the GATE ${config.sourcePaper} syllabus.
These questions should represent actual or high-quality representative exam questions from actual papers (CS, MA, ST) but adapted/framed for the GATE Data Science & AI preparation.
They must be print-ready, beautifully typeset, and extremely professional.

Subject: "${config.subject}"
Subtopics to cover:
${config.subtopics.map(s => `  - "${s}"`).join("\n")}

You MUST follow these strict guidelines:
1. For MCQ and MSQ, provide exactly 4 options (A, B, C, D).
2. For NAT, there are no options, and correctAnswer must be a clean, exact numeric string (e.g., "15", "0.5", "0.125").
3. Wrap ALL math, equations, matrices, variables, intervals, sets, and formulas in standard LaTeX: $...$ for inline formulas and $$...$$ for block formulas.
4. Ensure the solutionDerivation field is a rich, step-by-step rigorous analytical derivation.
`;

  const models = [
    "gemini-3-flash-preview",
    "gemini-3.1-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.5-flash"
  ];

  let attemptsLeft = 6;
  let currentModelIndex = 0;

  while (attemptsLeft > 0) {
    const modelName = models[currentModelIndex];
    try {
      log(`Sending API request for ${config.subject} (Batch ${config.batchNo}) - ${config.count} questions using model ${modelName}...`);
      const response = await ai.models.generateContent({
        model: modelName,
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          temperature: 0.15,
          responseMimeType: "application/json",
          responseSchema: batchSchema
        }
      });

      const jsonText = response.text || "";
      if (!jsonText.trim()) {
        throw new Error("Empty response from Gemini.");
      }

      const questions = JSON.parse(jsonText) as Question[];
      log(`Successfully received ${questions.length} questions for ${config.subject} (Batch ${config.batchNo}) using model ${modelName}`);
      return questions;
    } catch (err: any) {
      log(`Error with model ${modelName} on Batch ${config.batchNo}: ${err.message}`);
      attemptsLeft--;
      
      // Move to next model
      currentModelIndex = (currentModelIndex + 1) % models.length;

      if (attemptsLeft > 0) {
        log("Waiting 5 seconds before trying next model...");
        await delay(5000);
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
    log("GEMINI_API_KEY is not configured.");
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

  log("Starting retrieval of 555 high-quality questions across CS, MA, and ST...");

  // Backup
  fs.copyFileSync("./src/data/questions.ts", "./src/data/questions.ts.bak_merge");
  log("Backup of questions.ts created at questions.ts.bak_merge");

  let totalAdded = 0;

  for (const config of batches) {
    try {
      // Fetch batch questions
      const questions = await fetchBatch(ai, config);
      if (questions.length === 0) continue;

      // Read current state of file to get current list
      const currentContent = fs.readFileSync("./src/data/questions.ts", "utf-8");
      
      // Locate current array
      const startIndex = currentContent.indexOf("export const generalAptitudeQuestions: Question[] = [");
      const endIndex = currentContent.indexOf("];\n\nexport function parameterizeQuestion");

      if (startIndex === -1 || endIndex === -1) {
        log("Could not locate the generalAptitudeQuestions array boundaries.");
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

        // Verify matches config
        q.subject = config.subject;

        const isDuplicate = existingList.some(
          existing => existing.questionText.trim().toLowerCase() === q.questionText.trim().toLowerCase()
        );

        if (!isDuplicate) {
          existingList.push(q);
          batchAdded++;
          totalAdded++;
        }
      }

      log(`Merged ${batchAdded} unique questions from this batch.`);
      log(`Running total count: ${existingList.length} questions.`);

      // Write back to questions.ts
      const newArrayString = `export const generalAptitudeQuestions: Question[] = ${JSON.stringify(existingList, null, 2)};`;
      const updatedContent = beforeArray + newArrayString + afterArray;
      
      fs.writeFileSync("./src/data/questions.ts", updatedContent, "utf-8");
      log(`Incremental update successful for Batch ${config.batchNo} of ${config.subject}.`);

      log("Sleeping 5 seconds to comply with standard free tier API rate limits...");
      await delay(5000);
    } catch (err: any) {
      log(`Skipping batch due to error: ${err.message}`);
      log("Sleeping 15 seconds to reset limits and recover...");
      await delay(15000);
    }
  }

  log(`\n======================================================`);
  log(`Finished processing all batches!`);
  log(`Successfully added ${totalAdded} high-quality unique questions.`);
  log(`======================================================`);
}

run();
