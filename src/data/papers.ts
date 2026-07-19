export interface ExamPaper {
  id: string;
  name: string;
  code: string;
  year: number;
  discipline: "Data Science & AI" | "Computer Science & IT" | "Mathematics & Stats";
  description: string;
  syllabusWeights: {
    [volume: string]: number; // Percentage of weight
  };
}

export const historicPapers: ExamPaper[] = [
  // --- DATA SCIENCE & AI (DA) ---
  {
    id: "2024-da",
    name: "GATE 2024 Data Science & AI",
    code: "DA",
    year: 2024,
    discipline: "Data Science & AI",
    description: "The official inaugural GATE DA paper. Tests advanced Probability, Linear Algebra, Machine Learning models (SVM, Decision Trees), SQL queries, and AI alpha-beta pruning.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 15,
      "Volume III — Linear Algebra": 15,
      "Volume IV — Calculus & Optimization": 10,
      "Volume V — Programming, Data Structures & Algorithms": 15,
      "Volume VI — Database Management Systems": 10,
      "Volume VII — Machine Learning": 10,
      "Volume VIII — Artificial Intelligence": 10
    }
  },
  {
    id: "2025-da-model",
    name: "GATE 2025 DA (Official Model Paper)",
    code: "DA-M",
    year: 2025,
    discipline: "Data Science & AI",
    description: "Prepared by organizing IISc/IIT expert committees to model the updated machine learning and logic paradigms.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 15,
      "Volume III — Linear Algebra": 15,
      "Volume IV — Calculus & Optimization": 10,
      "Volume V — Programming, Data Structures & Algorithms": 15,
      "Volume VI — Database Management Systems": 10,
      "Volume VII — Machine Learning": 10,
      "Volume VIII — Artificial Intelligence": 10
    }
  },

  // --- COMPUTER SCIENCE (CS) ---
  {
    id: "2024-cs-1",
    name: "GATE 2024 Computer Science (Session 1)",
    code: "CS-1",
    year: 2024,
    discipline: "Computer Science & IT",
    description: "Standard CS paper featuring key questions on BST, Relational Database normalizing, and Propositional logic.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 25,
      "Volume VI — Database Management Systems": 15,
      "Volume VIII — Artificial Intelligence": 5
    }
  },
  {
    id: "2024-cs-2",
    name: "GATE 2024 Computer Science (Session 2)",
    code: "CS-2",
    year: 2024,
    discipline: "Computer Science & IT",
    description: "Second session focusing on complex recursion, functional dependencies, and graph algorithms.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 25,
      "Volume VI — Database Management Systems": 15,
      "Volume VIII — Artificial Intelligence": 5
    }
  },
  {
    id: "2023-cs-1",
    name: "GATE 2023 Computer Science (Session 1)",
    code: "CS-1",
    year: 2023,
    discipline: "Computer Science & IT",
    description: "Features classic queries on system of linear equations, limit bounds, and asymptotic Python complexity.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 20,
      "Volume VI — Database Management Systems": 15,
      "Volume III — Linear Algebra": 10
    }
  },
  {
    id: "2023-cs-2",
    name: "GATE 2023 Computer Science (Session 2)",
    code: "CS-2",
    year: 2023,
    discipline: "Computer Science & IT",
    description: "Rigorous algorithmic questions regarding binary search trees and transitive database dependencies.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 20,
      "Volume VI — Database Management Systems": 15,
      "Volume III — Linear Algebra": 10
    }
  },
  {
    id: "2022-cs-1",
    name: "GATE 2022 Computer Science (Session 1)",
    code: "CS-1",
    year: 2022,
    discipline: "Computer Science & IT",
    description: "Focuses on graph theories, relational algebra joins, and discrete numerical expectation.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 20,
      "Volume VI — Database Management Systems": 15,
      "Volume II — Probability & Statistics": 10
    }
  },
  {
    id: "2022-cs-2",
    name: "GATE 2022 Computer Science (Session 2)",
    code: "CS-2",
    year: 2022,
    discipline: "Computer Science & IT",
    description: "Highly abstract programming, logic, and relational calculus queries.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 22,
      "Volume VI — Database Management Systems": 15,
      "Volume II — Probability & Statistics": 10
    }
  },
  {
    id: "2021-cs-1",
    name: "GATE 2021 Computer Science (Session 1)",
    code: "CS-1",
    year: 2021,
    discipline: "Computer Science & IT",
    description: "Linear algebraic determinants, probability random variables, and sorting algorithms.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 22,
      "Volume VI — Database Management Systems": 12,
      "Volume III — Linear Algebra": 8
    }
  },
  {
    id: "2021-cs-2",
    name: "GATE 2021 Computer Science (Session 2)",
    code: "CS-2",
    year: 2021,
    discipline: "Computer Science & IT",
    description: "Excellent set of Bayes' theorem applications, system ranking, and tree heights.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 22,
      "Volume VI — Database Management Systems": 12,
      "Volume III — Linear Algebra": 8
    }
  },
  {
    id: "2020-cs",
    name: "GATE 2020 Computer Science",
    code: "CS",
    year: 2020,
    discipline: "Computer Science & IT",
    description: "A legendary paper emphasizing logic completeness, 3NF normalization, and numerical probability.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 25,
      "Volume VI — Database Management Systems": 15,
      "Volume II — Probability & Statistics": 10
    }
  },
  {
    id: "2019-cs",
    name: "GATE 2019 Computer Science",
    code: "CS",
    year: 2019,
    discipline: "Computer Science & IT",
    description: "Classic paper with famous general aptitude questions, cone volumes, and opposite-train relative speed.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 25,
      "Volume VI — Database Management Systems": 12,
      "Volume III — Linear Algebra": 10
    }
  },
  {
    id: "2018-cs",
    name: "GATE 2018 Computer Science",
    code: "CS",
    year: 2018,
    discipline: "Computer Science & IT",
    description: "Focus on hash tables, binary trees, database constraints, and limit functions.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 25,
      "Volume VI — Database Management Systems": 10,
      "Volume IV — Calculus & Optimization": 8
    }
  },
  {
    id: "2017-cs-1",
    name: "GATE 2017 Computer Science (Session 1)",
    code: "CS-1",
    year: 2017,
    discipline: "Computer Science & IT",
    description: "Features deep tree parsing, relational tuple calculus, and vector spaces.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 22,
      "Volume VI — Database Management Systems": 12,
      "Volume III — Linear Algebra": 10
    }
  },
  {
    id: "2017-cs-2",
    name: "GATE 2017 Computer Science (Session 2)",
    code: "CS-2",
    year: 2017,
    discipline: "Computer Science & IT",
    description: "Highlights sorting stability, functional closures, and binomial expectation.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 22,
      "Volume VI — Database Management Systems": 12,
      "Volume II — Probability & Statistics": 10
    }
  },
  {
    id: "2016-cs-1",
    name: "GATE 2016 Computer Science (Session 1)",
    code: "CS-1",
    year: 2016,
    discipline: "Computer Science & IT",
    description: "Covers matrix multiplication complexities, SQL group-by syntax, and limit continuity.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 25,
      "Volume VI — Database Management Systems": 12,
      "Volume IV — Calculus & Optimization": 8
    }
  },
  {
    id: "2016-cs-2",
    name: "GATE 2016 Computer Science (Session 2)",
    code: "CS-2",
    year: 2016,
    discipline: "Computer Science & IT",
    description: "Recursive equations, transitive schemas, and Bayes updates for disease testing.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 25,
      "Volume VI — Database Management Systems": 12,
      "Volume II — Probability & Statistics": 10
    }
  },
  {
    id: "2015-cs-1",
    name: "GATE 2015 Computer Science (Session 1)",
    code: "CS-1",
    year: 2015,
    discipline: "Computer Science & IT",
    description: "Includes eigenvalues computation, stack sequence permuting, and SQL joins.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 20,
      "Volume VI — Database Management Systems": 15,
      "Volume III — Linear Algebra": 10
    }
  },
  {
    id: "2015-cs-2",
    name: "GATE 2015 Computer Science (Session 2)",
    code: "CS-2",
    year: 2015,
    discipline: "Computer Science & IT",
    description: "Graph connectivity algorithms, B+ tree node layouts, and conditional distribution metrics.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 20,
      "Volume VI — Database Management Systems": 15,
      "Volume II — Probability & Statistics": 10
    }
  },
  {
    id: "2015-cs-3",
    name: "GATE 2015 Computer Science (Session 3)",
    code: "CS-3",
    year: 2015,
    discipline: "Computer Science & IT",
    description: "Asymptotic complexity bounds, normalization closures, and propositional model checking.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 20,
      "Volume VI — Database Management Systems": 15,
      "Volume VIII — Artificial Intelligence": 5
    }
  },
  {
    id: "2014-cs-1",
    name: "GATE 2014 Computer Science (Session 1)",
    code: "CS-1",
    year: 2014,
    discipline: "Computer Science & IT",
    description: "Includes famous queue implementation using stacks, index normalization, and linear independence.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 20,
      "Volume VI — Database Management Systems": 15,
      "Volume III — Linear Algebra": 10
    }
  },
  {
    id: "2014-cs-2",
    name: "GATE 2014 Computer Science (Session 2)",
    code: "CS-2",
    year: 2014,
    discipline: "Computer Science & IT",
    description: "Evaluates sorting pivot mechanics, transaction serializability, and limit approximations.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 20,
      "Volume VI — Database Management Systems": 15,
      "Volume IV — Calculus & Optimization": 10
    }
  },
  {
    id: "2014-cs-3",
    name: "GATE 2014 Computer Science (Session 3)",
    code: "CS-3",
    year: 2014,
    discipline: "Computer Science & IT",
    description: "Covers BST validation algorithms, SQL nested subqueries, and Bayes' updates.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume V — Programming, Data Structures & Algorithms": 20,
      "Volume VI — Database Management Systems": 15,
      "Volume II — Probability & Statistics": 10
    }
  },

  // --- MATHEMATICS & STATISTICS (MA) ---
  {
    id: "2024-ma",
    name: "GATE 2024 Mathematics & Stats",
    code: "MA",
    year: 2024,
    discipline: "Mathematics & Stats",
    description: "Highly theoretical Probability density integration, vector space projections, and local extreme optimization.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2023-ma",
    name: "GATE 2023 Mathematics & Stats",
    code: "MA",
    year: 2023,
    discipline: "Mathematics & Stats",
    description: "Focus on random walk expectations, matrix diagonalizability, and Newton-Raphson gradients.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2022-ma",
    name: "GATE 2022 Mathematics & Stats",
    code: "MA",
    year: 2022,
    discipline: "Mathematics & Stats",
    description: "Continuous probability CDF curves, eigenvalue transformations, and gradient descent vectors.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2021-ma",
    name: "GATE 2021 Mathematics & Stats",
    code: "MA",
    year: 2021,
    discipline: "Mathematics & Stats",
    description: "Features deep multivariate calculus limits, joint PDF distributions, and null spaces.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2020-ma",
    name: "GATE 2020 Mathematics & Stats",
    code: "MA",
    year: 2020,
    discipline: "Mathematics & Stats",
    description: "Linear programming duality, Markov chains transition metrics, and Taylor remainder approximations.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2019-ma",
    name: "GATE 2019 Mathematics & Stats",
    code: "MA",
    year: 2019,
    discipline: "Mathematics & Stats",
    description: "Covers standard convergence criteria, orthogonal subspaces, and Bayes diagnostics.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2018-ma",
    name: "GATE 2018 Mathematics & Stats",
    code: "MA",
    year: 2018,
    discipline: "Mathematics & Stats",
    description: "Gradient optimizations, variance bounds, and trace metrics for symmetric positive definite matrices.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2017-ma",
    name: "GATE 2017 Mathematics & Stats",
    code: "MA",
    year: 2017,
    discipline: "Mathematics & Stats",
    description: "Multivariable differentials, Gaussian integration, and eigenvalues for block matrices.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2016-ma",
    name: "GATE 2016 Mathematics & Stats",
    code: "MA",
    year: 2016,
    discipline: "Mathematics & Stats",
    description: "Bayesian estimators, Singular Value Decomposition, and unconstrained convexity tests.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2015-ma",
    name: "GATE 2015 Mathematics & Stats",
    code: "MA",
    year: 2015,
    discipline: "Mathematics & Stats",
    description: "Probability density integrals, spectral mappings, and constrained Hessian optimization.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2014-ma",
    name: "GATE 2014 Mathematics & Stats",
    code: "MA",
    year: 2014,
    discipline: "Mathematics & Stats",
    description: "Determinants of Kronecker products, uniform distributions, and double integrals.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2013-ma",
    name: "GATE 2013 Mathematics & Stats",
    code: "MA",
    year: 2013,
    discipline: "Mathematics & Stats",
    description: "Cauchy-Schwarz applications, joint distributions covariance, and Lagrange multipliers.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  },
  {
    id: "2012-ma",
    name: "GATE 2012 Mathematics & Stats",
    code: "MA",
    year: 2012,
    discipline: "Mathematics & Stats",
    description: "Rank-nullity theorem proofs, conditional density expectation, and limits of composite functions.",
    syllabusWeights: {
      "Volume I — General Aptitude": 15,
      "Volume II — Probability & Statistics": 40,
      "Volume III — Linear Algebra": 25,
      "Volume IV — Calculus & Optimization": 20
    }
  }
];
