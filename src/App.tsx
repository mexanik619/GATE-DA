import React, { useState, useMemo, useEffect, lazy, Suspense } from "react";
import { generalAptitudeQuestions, Question, getQuestionsForPaper, getAllCompiledQuestions } from "./data/questions";
import { historicPapers } from "./data/papers";
import { StatsDashboard } from "./components/StatsDashboard";
import { PrintControls, PrintSettings } from "./components/PrintControls";
import { MathRenderer } from "./components/MathRenderer";
import { QuestionDiagram } from "./components/QuestionDiagram";
import { QuestionImages } from "./components/QuestionImages";
import { PapersSimulator } from "./components/PapersSimulator";
import { loadImported, saveImported, mergeById } from "./lib/importedStore";

// Loaded on demand so pdf.js is not part of the main bundle
const PdfImporter = lazy(() => import("./components/PdfImporter").then((m) => ({ default: m.PdfImporter })));
import {
  Book,
  Search,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff,
  Printer,
  Sparkles,
  Award,
  Filter,
  RefreshCw,
  Layout,
  BookOpen,
  ArrowRight,
  FileText
} from "lucide-react";

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<"interactive" | "typeset" | "papers" | "import">("interactive");

  // Previous-year questions imported from PDFs (stored in this browser)
  const [importedQuestions, setImportedQuestions] = useState<Question[]>([]);
  useEffect(() => {
    let alive = true;
    loadImported().then((qs) => alive && setImportedQuestions(qs));
    return () => {
      alive = false;
    };
  }, []);
  const handleAddImported = async (qs: Question[]) => {
    const next = mergeById(importedQuestions, qs);
    setImportedQuestions(next);
    if (!(await saveImported(next))) {
      alert("Browser storage refused to save these questions, so they will be lost on refresh. Use Export JSON to keep a copy.");
    }
  };
  const handleClearImported = async () => {
    setImportedQuestions([]);
    await saveImported([]);
    if (selectedPaperId === "ImportedPYQ") setSelectedPaperId("All");
  };

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedTopic, setSelectedTopic] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<number | null>(null);
  const [selectedPaperId, setSelectedPaperId] = useState<string>("All");

  const currentQuestionsPool = useMemo(() => {
    if (selectedPaperId === "ImportedPYQ") {
      return importedQuestions;
    }
    if (selectedPaperId === "RawBasePool") {
      return generalAptitudeQuestions;
    }
    if (selectedPaperId === "All" || selectedPaperId === "AllPapers") {
      return getAllCompiledQuestions();
    }
    return getQuestionsForPaper(selectedPaperId);
  }, [selectedPaperId, importedQuestions]);

  // Unique list of subjects for filter
  const subjects = useMemo(() => {
    const list = new Set([...getAllCompiledQuestions(), ...importedQuestions].map((q) => q.subject));
    return ["All", ...Array.from(list)];
  }, [importedQuestions]);

  // Custom Selection State for custom assignments
  const [selectedQuestionIds, setSelectedQuestions] = useState<string[]>([]);

  // Synchronize selected question IDs when selectedPaperId changes
  useEffect(() => {
    const pool = currentQuestionsPool;
    if (selectedPaperId === "All" || selectedPaperId === "AllPapers") {
      // For the massive 2,340 database, select the first 15 questions by default to avoid PDF bloat
      setSelectedQuestions(pool.slice(0, 15).map((q) => q.id));
    } else {
      // For specific historic papers or raw pool, select all questions by default
      setSelectedQuestions(pool.map((q) => q.id));
    }
  }, [selectedPaperId, currentQuestionsPool]);

  // Interactive Quiz States
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState<Record<string, boolean>>({});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [showPDFGuide, setShowPDFGuide] = useState(false);
  const [typesetKey, setTypesetKey] = useState(0);

  // Printing Settings State
  const [printSettings, setPrintSettings] = useState<PrintSettings>({
    fontSize: "base",
    roughSpace: "md",
    includeKey: true,
    includeYear: true,
    includeMarks: true,
    includeStars: true,
    segregateChapters: false,
    chapterLimits: {
      "Volume I — General Aptitude": 5,
      "Volume II — Probability & Statistics": 5,
      "Volume III — Linear Algebra": 5,
      "Volume IV — Calculus & Optimization": 5,
      "Volume V — Programming, Data Structures & Algorithms": 5,
      "Volume VI — Database Management Systems": 5,
      "Volume VII — Machine Learning": 5,
      "Volume VIII — Artificial Intelligence": 5,
      "Volume IX — Outside GATE DA Syllabus": 0
    }
  });

  // Pagination for high performance on 2,340 questions
  const [pageSize, setPageSize] = useState(15);
  const [visibleCount, setVisibleCount] = useState(15);
  useEffect(() => {
    setVisibleCount(pageSize);
  }, [selectedPaperId, selectedSubject, selectedTopic, selectedYear, selectedDifficulty, searchQuery, pageSize]);

  // Unique list of topics for filter (relative to selected subject)
  const topics = useMemo(() => {
    const pool = selectedSubject === "All"
      ? currentQuestionsPool
      : currentQuestionsPool.filter((q) => q.subject === selectedSubject);
    const list = new Set(pool.map((q) => q.topic));
    return ["All", ...Array.from(list)];
  }, [selectedSubject, currentQuestionsPool]);

  // Unique list of years for filter
  const years = useMemo(() => {
    const list = new Set([...generalAptitudeQuestions, ...importedQuestions].map((q) => q.year));
    return ["All", ...Array.from(list).sort((a, b) => b.localeCompare(a))];
  }, [importedQuestions]);

  // Filtered Questions list
  const filteredQuestions = useMemo(() => {
    return currentQuestionsPool.filter((q) => {
      const matchesSearch =
        q.questionText.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.qNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (q.options && q.options.some((o) => o.text.toLowerCase().includes(searchQuery.toLowerCase())));

      const matchesSubject = selectedSubject === "All" || q.subject === selectedSubject;
      const matchesTopic = selectedTopic === "All" || q.topic === selectedTopic;
      const matchesYear = selectedYear === "All" || q.year === selectedYear;
      const matchesDifficulty = selectedDifficulty === null || q.difficulty === selectedDifficulty;

      return matchesSearch && matchesSubject && matchesTopic && matchesYear && matchesDifficulty;
    });
  }, [currentQuestionsPool, searchQuery, selectedSubject, selectedTopic, selectedYear, selectedDifficulty]);

  // Get the list of questions to print based on settings
  const printableQuestionsData = useMemo(() => {
    if (printSettings.segregateChapters) {
      const grouped: Record<string, Question[]> = {};
      const uniqueSubjects = subjects.filter((s) => s !== "All");
      
      uniqueSubjects.forEach((sub) => {
        grouped[sub] = [];
      });

      // Populate based on currentQuestionsPool
      const pool = currentQuestionsPool;
      pool.forEach((q) => {
        if (grouped[q.subject]) {
          grouped[q.subject].push(q);
        }
      });

      const finalChaptersList: { subject: string; questions: Question[] }[] = [];
      uniqueSubjects.forEach((sub) => {
        const limit = printSettings.chapterLimits?.[sub] ?? 5;
        const sliced = (grouped[sub] || []).slice(0, limit);
        if (sliced.length > 0) {
          finalChaptersList.push({
            subject: sub,
            questions: sliced
          });
        }
      });

      return {
        isSegregated: true,
        chapters: finalChaptersList
      };
    } else {
      const selectedQuestions = currentQuestionsPool.filter((q) => selectedQuestionIds.includes(q.id));
      return {
        isSegregated: false,
        questions: selectedQuestions
      };
    }
  }, [currentQuestionsPool, selectedQuestionIds, printSettings.segregateChapters, printSettings.chapterLimits, subjects]);

  // Handle choice selection in interactive mode
  const handleSelectChoice = (questionId: string, choiceLabel: string) => {
    if (isAnswerSubmitted[questionId]) return; // locked once submitted
    setUserAnswers((prev) => ({ ...prev, [questionId]: choiceLabel }));
  };

  // Submit answer for interactive feedback
  const handleSubmitAnswer = (questionId: string) => {
    if (!userAnswers[questionId]) return;
    setIsAnswerSubmitted((prev) => ({ ...prev, [questionId]: true }));
    setRevealedSolutions((prev) => ({ ...prev, [questionId]: true }));
  };

  // Toggle solutions visibility individually
  const toggleSolution = (questionId: string) => {
    setRevealedSolutions((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  // Checkbox toggle for custom selection
  const handleToggleSelectQuestion = (questionId: string) => {
    setSelectedQuestions((prev) =>
      prev.includes(questionId) ? prev.filter((id) => id !== questionId) : [...prev, questionId]
    );
  };

  // Helper for batch selection
  const handleSelectAll = () => {
    setSelectedQuestions(filteredQuestions.map((q) => q.id));
  };

  const handleClearSelection = () => {
    setSelectedQuestions([]);
  };

  // Reset progress
  const handleResetProgress = () => {
    setUserAnswers({});
    setIsAnswerSubmitted({});
    setRevealedSolutions({});
  };

  // Trigger standard browser print
  const triggerPrint = () => {
    window.print();
  };

  // Render score stats
  const attemptedCount = Object.keys(isAnswerSubmitted).length;
  const correctCount = Object.keys(isAnswerSubmitted).filter(
    (id) => {
      const key = currentQuestionsPool.find((q) => q.id === id)?.correctAnswer;
      return !!key && userAnswers[id] === key;
    }
  ).length;

  return (
    <div className="min-h-screen flex flex-col font-sans text-neutral-850 selection:bg-neutral-200">
      
      {/* HEADER SECTION - Hidden when printing */}
      <header className="bg-white text-neutral-900 no-print border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-neutral-950 text-white rounded">
              <Book className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-display tracking-tight text-neutral-950">
                GATE DA Master Question Bank
              </h1>
              <p className="text-[10px] text-neutral-400 font-mono mt-0.5 tracking-wider uppercase">
                {selectedSubject === "All" ? "ALL SYLLABUS VOLUMES I - VIII" : selectedSubject} • STUDY & TYPESETTING ENGINE
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-1 bg-neutral-50 p-1 rounded border border-neutral-200">
            <button
              onClick={() => setActiveTab("interactive")}
              className={`flex items-center gap-2 py-1.5 px-3 rounded text-xs font-medium transition-all cursor-pointer ${
                activeTab === "interactive"
                  ? "bg-neutral-950 text-white shadow-xs"
                  : "text-neutral-500 hover:text-neutral-950"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Practice & Study
            </button>
            <button
              onClick={() => setActiveTab("papers")}
              className={`flex items-center gap-2 py-1.5 px-3 rounded text-xs font-medium transition-all cursor-pointer ${
                activeTab === "papers"
                  ? "bg-neutral-950 text-white shadow-xs"
                  : "text-neutral-500 hover:text-neutral-950"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              36 Papers Simulator
            </button>
            <button
              onClick={() => setActiveTab("typeset")}
              className={`flex items-center gap-2 py-1.5 px-3 rounded text-xs font-medium transition-all cursor-pointer ${
                activeTab === "typeset"
                  ? "bg-neutral-950 text-white shadow-xs"
                  : "text-neutral-500 hover:text-neutral-950"
              }`}
            >
              <Layout className="w-3.5 h-3.5" />
              Textbook Print Mode
            </button>
            <button
              onClick={() => setActiveTab("import")}
              className={`flex items-center gap-2 py-1.5 px-3 rounded text-xs font-medium transition-all cursor-pointer ${
                activeTab === "import"
                  ? "bg-neutral-950 text-white shadow-xs"
                  : "text-neutral-500 hover:text-neutral-950"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Import PDFs
            </button>
          </div>
        </div>
      </header>

      {/* CORE WORKSPACE */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        {activeTab === "import" ? (
          <Suspense fallback={<div className="text-xs font-mono text-neutral-400 py-12 text-center">Loading importer…</div>}>
            <PdfImporter
              imported={importedQuestions}
              onAdd={handleAddImported}
              onClearAll={handleClearImported}
            />
          </Suspense>
        ) : activeTab === "papers" ? (
          <PapersSimulator
            onSelectQuestionsForPrint={(ids) => setSelectedQuestions(ids)}
            onSwitchToTab={(tab) => setActiveTab(tab)}
            onSelectPaperId={(id) => setSelectedPaperId(id)}
          />
        ) : (
          <>
            {/* STATS OVERVIEW - Hidden when printing */}
            <StatsDashboard questions={filteredQuestions} />

            <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* CONTROL SIDEBAR - Hidden when printing */}
          <aside className="w-full lg:w-80 space-y-6 shrink-0 no-print">
            
            {/* Textbook Cover Mimic card */}
            <div className="bg-white border border-neutral-200 rounded-lg p-5 shadow-xs">
              <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest mb-1.5">OFFICIAL SYLLABUS DOCUMENT</div>
              <h2 className="font-serif italic font-semibold text-xl text-neutral-900 leading-tight animate-fade-in">
                {selectedSubject === "All" ? "Complete Syllabus" : selectedSubject.replace("Volume ", "Vol. ")}
              </h2>
              <div className="w-12 h-0.5 bg-neutral-950 my-3"></div>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {selectedSubject === "All"
                  ? "Access the complete set of GATE Data Science & AI syllabus volumes beautifully typeset and formatted for rigorous study."
                  : getSubjectDescription(selectedSubject)}
              </p>
              
              <div className="border-t border-neutral-100 pt-3 mt-4 space-y-2 text-xs font-mono text-neutral-400">
                <div className="flex justify-between">
                  <span>Target Exam:</span>
                  <span className="text-neutral-950 font-semibold">GATE DA & CS</span>
                </div>
                <div className="flex justify-between">
                  <span>Questions Loaded:</span>
                  <span className="text-neutral-950 font-semibold">{generalAptitudeQuestions.length}</span>
                </div>
              </div>
            </div>

            {/* Filter Panel */}
            <div className="bg-white border border-neutral-200 rounded-lg p-5 space-y-5">
              <h3 className="font-display font-semibold text-neutral-900 text-sm flex items-center gap-2 border-b border-neutral-100 pb-2">
                <Filter className="w-4 h-4 text-neutral-500" />
                Filter Database
              </h3>

              {/* Paper Selection */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono font-medium text-neutral-400 uppercase tracking-wider">
                  Paper Mode
                </label>
                <select
                  value={selectedPaperId}
                  onChange={(e) => {
                    setSelectedPaperId(e.target.value);
                    setSelectedSubject("All");
                    setSelectedTopic("All");
                    setSelectedYear("All");
                    setSelectedDifficulty(null);
                  }}
                  className="w-full py-1.5 px-2 text-xs border border-neutral-200 rounded-md focus:outline-hidden focus:border-neutral-900 bg-neutral-50/40 font-medium text-neutral-700 cursor-pointer"
                >
                  <option value="All">Master Question Bank (Complete Database — 2,340 Qs)</option>
                  <option value="RawBasePool">Raw Question Bank ({generalAptitudeQuestions.length} Unique Base Questions)</option>
                  <option value="ImportedPYQ">Imported PYQs from PDF ({importedQuestions.length} Qs)</option>
                  <optgroup label="36 Historic Question Papers">
                    {historicPapers.map((paper) => (
                      <option key={paper.id} value={paper.id}>
                        {paper.name} ({paper.discipline})
                      </option>
                    ))}
                  </optgroup>
                </select>
                {selectedPaperId !== "All" && (
                  <div className="text-[10px] bg-neutral-50 text-neutral-600 rounded p-2 border border-neutral-150 flex flex-col gap-1">
                    <span className="font-semibold text-neutral-900">
                      Currently studying: {selectedPaperId === "ImportedPYQ" ? `Imported PYQs (${importedQuestions.length} Qs)` : selectedPaperId === "RawBasePool" ? `Raw Question Bank (${generalAptitudeQuestions.length} Qs)` : historicPapers.find(p => p.id === selectedPaperId)?.name}
                    </span>
                    <span>
                      {selectedPaperId === "ImportedPYQ"
                        ? "Real previous-year questions imported from your PDFs, labelled by subject, topic and difficulty."
                        : selectedPaperId === "RawBasePool"
                        ? `${generalAptitudeQuestions.length} unique raw questions extracted directly from our exam database with zero repetitions.`
                        : `${getQuestionsForPaper(selectedPaperId).length} weight-balanced, syllabus-compliant questions specifically compiled for this paper.`}
                    </span>
                    <button
                      onClick={() => setSelectedPaperId("All")}
                      className="text-left font-semibold text-neutral-900 hover:underline mt-1 font-mono text-[9px] uppercase tracking-wide cursor-pointer"
                    >
                      ← Reset to Master Database
                    </button>
                  </div>
                )}
              </div>

              {/* Volume Select */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono font-medium text-neutral-400 uppercase tracking-wider">
                  Syllabus Volume
                </label>
                <select
                  value={selectedSubject}
                  onChange={(e) => {
                    setSelectedSubject(e.target.value);
                    setSelectedTopic("All");
                  }}
                  className="w-full py-1.5 px-2 text-xs border border-neutral-200 rounded-md focus:outline-hidden focus:border-neutral-900 bg-neutral-50/40 font-medium text-neutral-700 cursor-pointer"
                >
                  {subjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub === "All" ? "All Volumes (Full Syllabus)" : sub}
                    </option>
                  ))}
                </select>
              </div>

              {/* Keyword Search */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono font-medium text-neutral-400 uppercase tracking-wider">
                  Search Keywords
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search keywords, years..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs border border-neutral-200 rounded-md focus:outline-hidden focus:border-neutral-900 bg-neutral-50/40"
                  />
                </div>
              </div>

              {/* Topic Select */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono font-medium text-neutral-400 uppercase tracking-wider">
                  Syllabus Topic
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {topics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setSelectedTopic(topic)}
                      className={`py-1 px-2.5 rounded text-xs transition-all cursor-pointer ${
                        selectedTopic === topic
                          ? "bg-neutral-950 text-white font-medium"
                          : "bg-neutral-50 hover:bg-neutral-100 text-neutral-600 border border-neutral-200/60"
                      }`}
                    >
                      {topic === "All" ? "All Topics" : topic}
                    </button>
                  ))}
                </div>
              </div>

              {/* Year Select */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono font-medium text-neutral-400 uppercase tracking-wider">
                  Year of Paper
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {years.map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => setSelectedYear(year)}
                      className={`py-1 rounded text-xs font-mono transition-all border cursor-pointer ${
                        selectedYear === year
                          ? "bg-neutral-950 text-white border-neutral-950 font-medium"
                          : "bg-white hover:bg-neutral-50 text-neutral-600 border-neutral-200"
                      }`}
                    >
                      {year}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Star Filter */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono font-medium text-neutral-400 uppercase tracking-wider">
                  Difficulty Rating
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setSelectedDifficulty(null)}
                    className={`py-1 px-2.5 rounded text-xs transition-all border cursor-pointer ${
                      selectedDifficulty === null
                        ? "bg-neutral-950 text-white border-neutral-950 font-medium"
                        : "bg-white hover:bg-neutral-50 text-neutral-600 border-neutral-200"
                    }`}
                  >
                    All
                  </button>
                  {[1, 2, 3, 4, 5].map((stars) => (
                    <button
                      key={stars}
                      onClick={() => setSelectedDifficulty(stars)}
                      className={`p-1.5 rounded text-xs transition-all border flex items-center justify-center cursor-pointer ${
                        selectedDifficulty === stars
                          ? "bg-neutral-950 text-white border-neutral-950 font-medium"
                          : "bg-white hover:bg-neutral-50 text-neutral-500 border-neutral-200"
                      }`}
                      title={`${stars} Star Difficulty`}
                    >
                      <span className="text-neutral-800">★</span>
                      <span className="text-[10px] font-mono ml-0.5">{stars}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Questions per Load settings */}
              <div className="space-y-2 pt-3 border-t border-neutral-100">
                <label className="block text-[10px] font-mono font-bold text-neutral-450 uppercase tracking-wider flex justify-between items-center">
                  <span>Questions loaded per turn</span>
                  <span className="text-neutral-950 bg-neutral-100 px-1.5 py-0.5 rounded text-[9px] font-bold">{pageSize} items</span>
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {[10, 15, 30, 50].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setPageSize(size);
                        setVisibleCount(size);
                      }}
                      className={`py-1 text-[10px] font-mono border rounded transition-all cursor-pointer ${
                        pageSize === size
                          ? "bg-neutral-950 border-neutral-950 text-white font-bold"
                          : "border-neutral-200 text-neutral-500 hover:bg-neutral-50"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 items-center">
                  <span className="text-[10px] text-neutral-400 font-mono">Custom Turn Limit:</span>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={pageSize}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(500, parseInt(e.target.value) || 1));
                      setPageSize(val);
                      setVisibleCount(val);
                    }}
                    className="w-16 py-0.5 px-1.5 text-[10px] font-mono border border-neutral-200 rounded focus:outline-hidden focus:border-neutral-900 bg-neutral-50/40 text-center font-bold text-neutral-900"
                  />
                </div>
              </div>
            </div>

            {/* Custom selection stats for building printable test sheets */}
            <div className="bg-white border border-neutral-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold font-display text-neutral-900">Custom Booklet Assembly</h4>
                <span className="text-[10px] bg-neutral-100 text-neutral-800 py-0.5 px-2 font-mono rounded">
                  {selectedQuestionIds.length} Chosen
                </span>
              </div>
              <p className="text-xs text-neutral-500 leading-normal">
                Check individual questions in the list to compose your custom printable booklet, or load preset question slices below:
              </p>
              
              {/* If on complete database, show high performance batch loaders */}
              {(selectedPaperId === "All" || selectedPaperId === "AllPapers") && (
                <div className="space-y-2 pt-2 border-t border-neutral-100 mt-2">
                  <label className="block text-[9px] font-mono font-bold text-neutral-400 uppercase tracking-wider">
                    DATABASE TYPESETTING BATCHES (2,340 Qs)
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    <select
                      onChange={(e) => {
                        const val = e.target.value;
                        const pool = currentQuestionsPool;
                        if (val === "all") {
                          if (confirm("Warning: Selecting all 2,340 questions will render a massive document with complex LaTeX equations. This might slow down your browser. Proceed?")) {
                            setSelectedQuestions(pool.map((q) => q.id));
                          }
                        } else if (val === "first15") {
                          setSelectedQuestions(pool.slice(0, 15).map((q) => q.id));
                        } else {
                          const [start, end] = val.split("-").map(Number);
                          setSelectedQuestions(pool.slice(start, end).map((q) => q.id));
                        }
                      }}
                      className="w-full py-1 px-1.5 text-xs border border-neutral-200 rounded-md focus:outline-hidden focus:border-neutral-900 bg-neutral-50/40 font-semibold text-neutral-700 cursor-pointer"
                    >
                      <option value="first15">Preset: First 15 Questions (Default)</option>
                      <option value="0-50">Batch 1: Questions 1 – 50</option>
                      <option value="50-100">Batch 2: Questions 51 – 100</option>
                      <option value="100-200">Batch 3: Questions 101 – 200</option>
                      <option value="200-300">Batch 4: Questions 201 – 300</option>
                      <option value="300-400">Batch 5: Questions 301 – 400</option>
                      <option value="400-500">Batch 6: Questions 401 – 500</option>
                      <option value="500-1000">Batch 7: Questions 501 – 1,000</option>
                      <option value="1000-1500">Batch 8: Questions 1,001 – 1,500</option>
                      <option value="1500-2000">Batch 9: Questions 1,501 – 2,000</option>
                      <option value="2000-2340">Batch 10: Questions 2,001 – 2,340</option>
                      <option value="all">Full Database: All 2,340 Questions (Lags Browser)</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="py-1 px-2 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-700 text-xs font-medium rounded transition-all cursor-pointer text-center"
                >
                  Select Filtered
                </button>
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="py-1 px-2 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-700 text-xs font-medium rounded transition-all cursor-pointer text-center"
                >
                  Clear All
                </button>
              </div>
            </div>

            {/* Interactive Mode Score Card */}
            {attemptedCount > 0 && activeTab === "interactive" && (
              <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-5 shadow-xs">
                <h4 className="font-display font-semibold text-neutral-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-neutral-800" />
                  Practice Session Score
                </h4>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold font-display text-neutral-900">{correctCount}</span>
                  <span className="text-sm text-neutral-500">/ {attemptedCount}</span>
                  <span className="text-xs text-neutral-600 font-mono ml-auto">
                    ({Math.round((correctCount / attemptedCount) * 100)}% Accuracy)
                  </span>
                </div>
                <button
                  onClick={handleResetProgress}
                  className="mt-3 w-full flex items-center justify-center gap-1.5 border border-neutral-200 hover:bg-neutral-100 text-neutral-800 text-xs py-1.5 px-3 rounded transition-all font-medium cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reset Session
                </button>
              </div>
            )}
          </aside>

          {/* MAIN DOCUMENT AREA */}
          <div className="flex-1 w-full print-container">
            
            {/* INTERACTIVE MODE - STUDY & PRACTICE */}
            {activeTab === "interactive" && (
              <div className="space-y-6 no-print">
                <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                  <div>
                    <h2 className="text-xl font-bold font-display text-neutral-900">
                      Study & Practice Workspace
                    </h2>
                    <p className="text-xs text-neutral-500 mt-1">
                      Showing {Math.min(visibleCount, filteredQuestions.length)} of {filteredQuestions.length} matched questions (From a total pool of {currentQuestionsPool.length})
                    </p>
                  </div>
                </div>

                {filteredQuestions.length === 0 ? (
                  <div className="text-center py-12 bg-white border border-neutral-200 rounded-lg">
                    <BookOpen className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                    <p className="text-neutral-500 text-sm font-medium">No questions match your current filter settings.</p>
                    <button
                      onClick={() => {
                        setSelectedTopic("All");
                        setSelectedYear("All");
                        setSearchQuery("");
                        setSelectedDifficulty(null);
                      }}
                      className="mt-3 text-xs bg-neutral-950 text-white font-medium py-1.5 px-4 rounded hover:bg-neutral-800 cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-6">
                      {filteredQuestions.slice(0, visibleCount).map((q, index) => {
                        const isSelected = selectedQuestionIds.includes(q.id);
                        const isAttempted = isAnswerSubmitted[q.id];
                        const selectedChoice = userAnswers[q.id];
                        const isCorrect = selectedChoice === q.correctAnswer;
                        const isSolRevealed = revealedSolutions[q.id];

                        return (
                          <div
                            key={q.id}
                            className={`bg-white border rounded-lg transition-all relative ${
                              isSelected ? "border-neutral-450 ring-1 ring-neutral-450" : "border-neutral-200"
                            }`}
                          >
                            {/* Card Header metadata */}
                            <div className="flex items-center justify-between border-b border-neutral-100 bg-neutral-50/50 px-5 py-3 rounded-t-lg text-xs font-mono text-neutral-400 select-none">
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleSelectQuestion(q.id)}
                                  className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-500 cursor-pointer"
                                  title="Toggle selection for print"
                                />
                                <span className="font-semibold text-neutral-700">
                                  {q.year} • {q.qNo} • {q.type}
                                </span>
                                <span className="text-neutral-250">|</span>
                                <span>{q.marks} Mark{q.marks > 1 ? "s" : ""}</span>
                              </div>

                              <div className="flex items-center gap-3">
                                <span>{q.subtopic}</span>
                                <span className="text-neutral-700 font-bold" title={`Difficulty: ${q.difficulty}/5 stars`}>
                                  {"★".repeat(q.difficulty)}
                                  {"☆".repeat(5 - q.difficulty)}
                                </span>
                              </div>
                            </div>

                            {/* Card Body */}
                            <div className="p-6 space-y-4">
                              <div className="text-neutral-900 font-medium leading-relaxed">
                                <MathRenderer text={q.questionText} />
                              </div>

                              {/* Render diagram if exists */}
                              {q.diagramType && (
                                <QuestionDiagram type={q.diagramType} />
                              )}
                              <QuestionImages images={q.images} />

                              {/* Options */}
                              {q.options && q.options.length > 0 && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                                  {q.options.map((option) => {
                                    const isOptionSelected = selectedChoice === option.label;
                                    let optionStyle = "border-neutral-200 bg-neutral-50/20 hover:bg-neutral-50";
                                    
                                    if (isOptionSelected) {
                                      optionStyle = isAttempted
                                        ? isCorrect
                                          ? "border-green-600 bg-green-50 text-green-900 font-medium"
                                          : "border-red-600 bg-red-50 text-red-900 font-medium"
                                        : "border-neutral-950 bg-neutral-100 text-neutral-950 font-medium";
                                    } else if (isAttempted && option.label === q.correctAnswer) {
                                      optionStyle = "border-green-600 bg-green-50/50 text-green-800 font-medium";
                                    }

                                    return (
                                      <button
                                        key={option.label}
                                        type="button"
                                        onClick={() => handleSelectChoice(q.id, option.label)}
                                        disabled={isAttempted}
                                        className={`flex items-start text-left gap-3 p-3.5 border rounded transition-all text-xs cursor-pointer ${optionStyle}`}
                                      >
                                        <span className="w-5 h-5 rounded-full border border-neutral-300 bg-white flex items-center justify-center text-[10px] font-mono shrink-0">
                                          {option.label}
                                        </span>
                                        <span className="pt-0.5 leading-relaxed">
                                          <MathRenderer text={option.text} />
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Controls & Feedback */}
                              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-neutral-100">
                                <div className="flex items-center gap-2">
                                  {!isAttempted ? (
                                    <button
                                      type="button"
                                      onClick={() => handleSubmitAnswer(q.id)}
                                      disabled={!selectedChoice}
                                      className={`text-xs font-semibold py-1.5 px-4 rounded transition-all cursor-pointer ${
                                        selectedChoice
                                          ? "bg-neutral-950 hover:bg-neutral-800 text-white shadow-xs"
                                          : "bg-neutral-100 text-neutral-400 cursor-not-allowed"
                                      }`}
                                    >
                                      Submit Answer
                                    </button>
                                  ) : (
                                    <div className="flex items-center gap-1.5 text-xs">
                                      {!q.correctAnswer ? (
                                        <span className="text-xs font-mono text-neutral-500">No answer key added for this question</span>
                                      ) : isCorrect ? (
                                        <span className="flex items-center gap-1 text-green-700 font-semibold bg-green-50 px-2 py-1 rounded border border-green-100">
                                          <CheckCircle className="w-4 h-4" />
                                          Correct! (Key: {q.correctAnswer})
                                        </span>
                                      ) : (
                                        <span className="flex items-center gap-1 text-red-700 font-semibold bg-red-50 px-2 py-1 rounded border border-red-100">
                                          <XCircle className="w-4 h-4" />
                                          Incorrect (Key: {q.correctAnswer})
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => toggleSolution(q.id)}
                                  className="text-neutral-500 hover:text-neutral-900 transition-all text-xs font-medium flex items-center gap-1 cursor-pointer"
                                >
                                  {isSolRevealed ? (
                                    <>
                                      <EyeOff className="w-3.5 h-3.5" />
                                      Hide Solution
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-3.5 h-3.5" />
                                      Reveal Derivation & Solution
                                    </>
                                  )}
                                </button>
                              </div>

                              {/* Revealed LaTeX Solution Block */}
                              {isSolRevealed && (
                                <div className="mt-4 p-5 bg-neutral-50/50 border border-neutral-200 rounded space-y-3 animation-fade-in text-xs">
                                  <div className="font-mono text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
                                    STEP-BY-STEP DERIVATION
                                  </div>
                                  <div className="text-neutral-800 leading-relaxed space-y-2">
                                    <MathRenderer text={q.solutionDerivation} />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {filteredQuestions.length > visibleCount && (
                      <div className="text-center py-8 border-t border-neutral-100 mt-6 bg-white rounded-lg border border-neutral-200 p-6 shadow-xs">
                        <p className="text-xs font-mono text-neutral-400 mb-3">
                          Showing {visibleCount} of {filteredQuestions.length} matched questions
                        </p>
                        <button
                          type="button"
                          onClick={() => setVisibleCount((prev) => prev + pageSize)}
                          className="bg-neutral-950 hover:bg-neutral-800 text-white font-medium text-xs py-2 px-6 rounded transition-all shadow-xs cursor-pointer inline-flex items-center gap-1.5 uppercase font-mono tracking-wider"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Load Next {pageSize} Questions
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TYPESET PRINT PREVIEW LAYOUT */}
            <div className={`${activeTab === "typeset" ? "block" : "hidden print:block"} bg-white border border-neutral-350 rounded-lg p-8 lg:p-12 shadow-sm font-sans max-w-4xl mx-auto print-container`}>
                
                {/* Embedded controls to live-edit the print version */}
                <PrintControls
                  settings={printSettings}
                  onChange={setPrintSettings}
                  onPrint={triggerPrint}
                  onRefreshMath={() => setTypesetKey((prev) => prev + 1)}
                />

                {/* Wrapper container for printable/exportable content */}
                <div id="printable-test-paper" className="bg-white" key={typesetKey}>
                  {/* TEXTBOOK METADATA BANNER - This acts as the printed header */}
                  <div className="border-b-4 border-neutral-950 pb-4 mb-8 text-center print-header">
                  <div className="text-xs font-mono font-bold tracking-widest text-neutral-400 uppercase">
                    GATE DATA SCIENCE & ARTIFICIAL INTELLIGENCE
                  </div>
                  <h1 className="text-2xl font-bold font-serif tracking-tight text-neutral-950 mt-1 uppercase">
                    Master Question Bank Booklet
                  </h1>
                  <p className="text-xs text-neutral-500 font-mono mt-1">
                    {selectedSubject === "All" ? "ALL VOLUMES (COMPLETE SYLLABUS)" : selectedSubject.toUpperCase()} • PRINT EDITION
                  </p>
                </div>

                {/* THE QUESTIONS LIST */}
                <div
                  className={`space-y-8 ${
                    printSettings.fontSize === "sm"
                      ? "text-xs"
                      : printSettings.fontSize === "lg"
                      ? "text-base"
                      : "text-sm"
                  }`}
                >
                  {(() => {
                    let globalQIndex = 1;
                    if (printableQuestionsData.isSegregated) {
                      return printableQuestionsData.chapters.map((chapter, chapterIdx) => {
                        return (
                          <div key={chapter.subject} className="space-y-4">
                            {/* Chapter segregation banner */}
                            <div className="border-y-2 border-neutral-950 py-3 my-6 bg-neutral-50/60 text-center print-avoid-break">
                              <div className="text-[10px] font-mono font-bold tracking-widest text-neutral-450 uppercase">
                                CHAPTER {chapterIdx + 1}
                              </div>
                              <h3 className="text-sm font-bold font-serif text-neutral-900 tracking-wide uppercase mt-0.5">
                                {chapter.subject}
                              </h3>
                              <span className="text-[9px] font-mono text-neutral-400 uppercase">
                                QUOTA CAPACITY: {chapter.questions.length} QUESTIONS TYPESET
                              </span>
                            </div>

                            <div className="space-y-8">
                              {chapter.questions.map((q) => {
                                const index = globalQIndex++;
                                return (
                                  <div key={q.id} className="print-avoid-break space-y-3 pb-6 border-b border-dashed border-neutral-200 last:border-0">
                                    {/* Question Labeling */}
                                    <div className="flex items-baseline justify-between select-none">
                                      <span className="font-display font-bold text-neutral-950">
                                        Question {index}. <span className="font-mono text-xs font-medium text-neutral-400">[{q.type}]</span>
                                      </span>
                                      
                                      <div className="text-[10px] font-mono text-neutral-400 space-x-1.5">
                                        {printSettings.includeYear && (
                                          <span>{q.year} • {q.qNo}</span>
                                        )}
                                        {printSettings.includeMarks && (
                                          <span>({q.marks} Mark{q.marks > 1 ? "s" : ""})</span>
                                        )}
                                        {printSettings.includeStars && (
                                          <span className="text-neutral-300">{"★".repeat(q.difficulty)}</span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Question Text */}
                                    <div className="text-neutral-900 leading-relaxed font-normal">
                                      <MathRenderer text={q.questionText} />
                                    </div>

                                    {/* Render diagram if exists in print */}
                                    {q.diagramType && (
                                      <div className="print-diagram my-3">
                                        <QuestionDiagram type={q.diagramType} />
                                      </div>
                                    )}
                                    <QuestionImages images={q.images} />

                                    {/* Vertically aligned checkboxes */}
                                    {q.options && q.options.length > 0 && (
                                      <div className="grid grid-cols-1 gap-2 pt-2 pl-4">
                                        {q.options.map((option) => (
                                          <div key={option.label} className="flex items-start gap-3">
                                            <div className="w-4 h-4 rounded-sm border border-neutral-400 bg-white flex items-center justify-center text-[9px] font-mono shrink-0 select-none print-checkbox mt-0.5">
                                              {option.label}
                                            </div>
                                            <span className="leading-relaxed text-neutral-850">
                                              <MathRenderer text={option.text} />
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    {/* NAT spacing for rough work */}
                                    {q.type === "NAT" && printSettings.roughSpace !== "none" && (
                                      <div
                                        className="border border-neutral-200 border-dashed rounded bg-neutral-50/50 flex items-center justify-center font-mono text-[10px] text-neutral-400 select-none mt-4"
                                        style={{
                                          height:
                                            printSettings.roughSpace === "sm"
                                              ? "50px"
                                              : printSettings.roughSpace === "lg"
                                              ? "150px"
                                              : "100px"
                                        }}
                                      >
                                        [Space for Rough Work / Calculations]
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      });
                    } else {
                      return printableQuestionsData.questions.map((q, index) => {
                        return (
                          <div key={q.id} className="print-avoid-break space-y-3 pb-6 border-b border-dashed border-neutral-200 last:border-0">
                            {/* Question Labeling */}
                            <div className="flex items-baseline justify-between select-none">
                              <span className="font-display font-bold text-neutral-950">
                                Question {index + 1}. <span className="font-mono text-xs font-medium text-neutral-400">[{q.type}]</span>
                              </span>
                              
                              <div className="text-[10px] font-mono text-neutral-400 space-x-1.5">
                                {printSettings.includeYear && (
                                  <span>{q.year} • {q.qNo}</span>
                                )}
                                {printSettings.includeMarks && (
                                  <span>({q.marks} Mark{q.marks > 1 ? "s" : ""})</span>
                                )}
                                {printSettings.includeStars && (
                                  <span className="text-neutral-300">{"★".repeat(q.difficulty)}</span>
                                )}
                              </div>
                            </div>

                            {/* Question Text */}
                            <div className="text-neutral-900 leading-relaxed font-normal">
                              <MathRenderer text={q.questionText} />
                            </div>

                            {/* Render diagram if exists in print */}
                            {q.diagramType && (
                              <div className="print-diagram my-3">
                                <QuestionDiagram type={q.diagramType} />
                              </div>
                            )}
                            <QuestionImages images={q.images} />

                            {/* Vertically aligned checkboxes */}
                            {q.options && q.options.length > 0 && (
                              <div className="grid grid-cols-1 gap-2 pt-2 pl-4">
                                {q.options.map((option) => (
                                  <div key={option.label} className="flex items-start gap-3">
                                    <div className="w-4 h-4 rounded-sm border border-neutral-400 bg-white flex items-center justify-center text-[9px] font-mono shrink-0 select-none print-checkbox mt-0.5">
                                      {option.label}
                                    </div>
                                    <span className="leading-relaxed text-neutral-850">
                                      <MathRenderer text={option.text} />
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* NAT spacing for rough work */}
                            {q.type === "NAT" && printSettings.roughSpace !== "none" && (
                              <div
                                className="border border-neutral-200 border-dashed rounded bg-neutral-50/50 flex items-center justify-center font-mono text-[10px] text-neutral-400 select-none mt-4"
                                style={{
                                  height:
                                    printSettings.roughSpace === "sm"
                                      ? "50px"
                                      : printSettings.roughSpace === "lg"
                                      ? "150px"
                                      : "100px"
                                }}
                              >
                                [Space for Rough Work / Calculations]
                              </div>
                            )}
                          </div>
                        );
                      });
                    }
                  })()}
                </div>

                {/* DETAILED ANSWER KEY SECTION - Printed on a fresh page */}
                {printSettings.includeKey && (
                  <div className="print-page-break border-t-4 border-neutral-950 mt-12 pt-8">
                    <div className="text-center border-b-2 border-neutral-900 pb-4 mb-6">
                      <h2 className="text-xl font-bold font-serif text-neutral-950 uppercase tracking-wide">
                        --- DETAILED ANSWER KEY & SOLUTIONS ---
                      </h2>
                      <p className="text-[10px] font-mono text-neutral-400 mt-1">
                        STEP-BY-STEP MATHEMATICAL DERIVATIONS & GRAPHICAL ANALYSES
                      </p>
                    </div>

                    <div className="space-y-6 text-sm text-neutral-850">
                      {(() => {
                        let solIndex = 1;
                        if (printableQuestionsData.isSegregated) {
                          return printableQuestionsData.chapters.map((chapter) => (
                            <div key={chapter.subject} className="space-y-4">
                              <div className="font-bold text-xs font-mono text-neutral-450 uppercase border-b border-neutral-200 pb-1 pt-3">
                                {chapter.subject} SOLUTIONS
                              </div>
                              {chapter.questions.map((q) => {
                                const index = solIndex++;
                                return (
                                  <div key={q.id} className="print-avoid-break space-y-2 border-b border-neutral-100 pb-4 last:border-0">
                                    <div className="flex items-baseline justify-between font-mono text-xs">
                                      <span className="font-bold text-neutral-950">
                                        Question {index}
                                      </span>
                                      <span className="bg-neutral-950 text-white px-2 py-0.5 font-bold rounded">
                                        CORRECT ANSWER: {q.correctAnswer || "—"}
                                      </span>
                                    </div>
                                    <div className="text-xs leading-relaxed text-neutral-600 pl-2 border-l-2 border-neutral-300">
                                      <MathRenderer text={q.solutionDerivation} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ));
                        } else {
                          return printableQuestionsData.questions.map((q, index) => (
                            <div key={q.id} className="print-avoid-break space-y-2 border-b border-neutral-100 pb-4 last:border-0">
                              <div className="flex items-baseline justify-between font-mono text-xs">
                                <span className="font-bold text-neutral-950">
                                  Question {index + 1}
                                </span>
                                <span className="bg-neutral-950 text-white px-2 py-0.5 font-bold rounded">
                                  CORRECT ANSWER: {q.correctAnswer || "—"}
                                </span>
                              </div>
                              
                              <div className="text-xs leading-relaxed text-neutral-600 pl-2 border-l-2 border-neutral-300">
                                <MathRenderer text={q.solutionDerivation} />
                              </div>
                            </div>
                          ));
                        }
                      })()}
                    </div>
                  </div>
                )}
                </div>
              </div>
            </div>
          </div>
          </>
        )}
      </main>

      {/* PRINT-ONLY FOOTER - shown on paper */}
      <footer className="mt-auto bg-neutral-100 text-neutral-600 border-t border-neutral-200 py-6 text-center text-xs font-mono no-print">
        <p>© 2026 GATE DA Master Question Bank. Compiled elegantly for offline study & prints.</p>
        <p className="mt-1 text-[10px] text-neutral-400">Powered by high-contrast typesetting & KaTeX</p>
      </footer>

      {/* WYSIWYG PDF EXPORT INSTRUCTIONAL DIALOG */}
      {showPDFGuide && (
        <div className="fixed inset-0 bg-neutral-900/65 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print" id="pdf-guide-modal">
          <div className="bg-white border-2 border-neutral-950 rounded-xl max-w-lg w-full p-6 lg:p-8 shadow-2xl relative font-sans animate-fade-in text-neutral-850">
            <div className="flex items-center gap-3 border-b border-neutral-200 pb-4 mb-5">
              <div className="p-2 bg-neutral-950 text-white rounded">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-neutral-950 text-base tracking-tight uppercase">
                  WYSIWYG PDF Export Guide
                </h3>
                <p className="text-[10px] text-neutral-400 font-mono tracking-wider uppercase mt-0.5">
                  Pixel-Perfect Vector Printing
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs leading-relaxed text-neutral-650">
              <p>
                Because this test paper contains complex mathematical equation formatting (<strong className="text-neutral-900">LaTeX / KaTeX</strong>), specialized bento vectors, and precise textbook layout flow, standard automated script generators will fail or output buggy, blank pages.
              </p>
              
              <p className="font-semibold text-neutral-900">
                To generate a professional, vector-sharp PDF in pure WYSIWYG format:
              </p>

              <div className="bg-neutral-50 rounded-lg border border-neutral-200 p-4 space-y-3 font-sans text-neutral-700">
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-neutral-950 text-white flex items-center justify-center font-mono font-bold text-[10px] shrink-0 mt-0.5">1</span>
                  <div>
                    <span className="font-bold text-neutral-950 block">Select "Save as PDF"</span>
                    In the Print Destination dropdown that appears, select <strong className="text-neutral-900">Save as PDF</strong> (or <strong className="text-neutral-900">Microsoft Print to PDF</strong>).
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-neutral-950 text-white flex items-center justify-center font-mono font-bold text-[10px] shrink-0 mt-0.5">2</span>
                  <div>
                    <span className="font-bold text-neutral-950 block">Enable Background Graphics</span>
                    Expand "More Settings" and ensure <strong className="text-neutral-900">Background graphics</strong> is checked. This preserves textbook grids, shaded elements, and physical custom styles.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-neutral-950 text-white flex items-center justify-center font-mono font-bold text-[10px] shrink-0 mt-0.5">3</span>
                  <div>
                    <span className="font-bold text-neutral-950 block">Adjust Margins to "None" or "Default"</span>
                    Set margins to <strong className="text-neutral-900">None</strong> or <strong className="text-neutral-900">Default</strong> for precise vertical grid alignment and page-break rules.
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-neutral-100 pt-5 mt-6">
              <button
                type="button"
                onClick={() => setShowPDFGuide(false)}
                className="py-2 px-4 rounded text-xs font-mono font-medium text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 transition-all border border-transparent cursor-pointer uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPDFGuide(false);
                  setTimeout(() => {
                    window.print();
                  }, 150);
                }}
                className="bg-neutral-950 hover:bg-neutral-800 text-white font-bold font-mono text-xs py-2 px-5 rounded-lg transition-all shadow-md cursor-pointer flex items-center gap-1.5 uppercase tracking-wider"
              >
                <Printer className="w-3.5 h-3.5" />
                Proceed to PDF Dialog
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getSubjectDescription(subject: string): string {
  switch (subject) {
    case "Volume I — General Aptitude":
      return "Beautifully typeset questions covering English grammar, vocabulary, verbal ability, numerical ability, and analytical reasoning.";
    case "Volume II — Probability & Statistics":
      return "Mathematical foundations of probability, random variables, conditional probabilities, Bayes' theorem, distributions, and statistical inference.";
    case "Volume III — Linear Algebra":
      return "Vector spaces, linear independence, matrices, determinants, systems of linear equations, eigenvalues, eigenvectors, and projections.";
    case "Volume IV — Calculus & Optimization":
      return "Limits, continuity, differentiability, single-variable calculus, optimization, local/global extrema, gradients, and directional derivatives.";
    case "Volume V — Programming, Data Structures & Algorithms":
      return "Programming in Python/C, basic data structures, arrays, stacks, queues, linked lists, trees, binary search trees, and searching/sorting algorithms.";
    case "Volume VI — Database Management Systems":
      return "Relational model, relational algebra, SQL, database design, normalization, functional dependencies, 1NF, 2NF, 3NF, BCNF, and transactions.";
    case "Volume VII — Machine Learning":
      return "Supervised learning, linear and logistic regression, Support Vector Machines (SVM), decision trees, neural networks, unsupervised clustering, and evaluation metrics.";
    case "Volume VIII — Artificial Intelligence":
      return "Search techniques, state space search, adversarial search, alpha-beta pruning, propositional and first-order logic, and AI reasoning.";
    default:
      return "Fully typeset questions and solutions matching the official GATE Data Science and Artificial Intelligence syllabus.";
  }
}
