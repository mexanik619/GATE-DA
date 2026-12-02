// KEEP IN SYNC with TAXONOMY in api/categorize.ts.
// Subject names match the strings already used in src/data/questions.ts.
export const UNCATEGORIZED = "Uncategorized";

export const TAXONOMY: Record<string, string[]> = {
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

export const SUBJECTS = Object.keys(TAXONOMY);
