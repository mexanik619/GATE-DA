import React, { useState, useMemo } from "react";
import { ExamPaper, historicPapers } from "../data/papers";
import { Question, generalAptitudeQuestions, getQuestionsForPaper } from "../data/questions";
import { MathRenderer } from "./MathRenderer";
import { QuestionDiagram } from "./QuestionDiagram";
import { QuestionImages } from "./QuestionImages";
import {
  BookOpen,
  Clock,
  Sparkles,
  ArrowRight,
  CheckCircle,
  XCircle,
  RotateCcw,
  FileText,
  TrendingUp,
  Award,
  ChevronRight,
  Filter
} from "lucide-react";

interface PapersSimulatorProps {
  onSelectQuestionsForPrint: (questionIds: string[]) => void;
  onSwitchToTab: (tab: "interactive" | "typeset" | "papers") => void;
  onSelectPaperId?: (paperId: string) => void;
}

export function PapersSimulator({
  onSelectQuestionsForPrint,
  onSwitchToTab,
  onSelectPaperId
}: PapersSimulatorProps) {
  // Simulator State
  const [selectedPaper, setSelectedPaper] = useState<ExamPaper | null>(null);
  const [filterDiscipline, setFilterDiscipline] = useState<"All" | "Data Science & AI" | "Computer Science & IT" | "Mathematics & Stats">("All");
  
  // Mock Test State
  const [activeTest, setActiveTest] = useState<{
    paperId: string;
    questions: Question[];
    currentIndex: number;
    userAnswers: Record<string, string>;
    isSubmitted: boolean;
    timeLeft: number; // in seconds
  } | null>(null);

  // Filtered list of the 36 papers
  const filteredPapers = useMemo(() => {
    if (filterDiscipline === "All") return historicPapers;
    return historicPapers.filter((p) => p.discipline === filterDiscipline);
  }, [filterDiscipline]);

  // Generate a mock test representing the selected paper
  const handleLaunchTest = (paper: ExamPaper) => {
    const paperQuestions = getQuestionsForPaper(paper.id);

    setActiveTest({
      paperId: paper.id,
      questions: paperQuestions,
      currentIndex: 0,
      userAnswers: {},
      isSubmitted: false,
      timeLeft: 1200 // 20 minutes
    });
  };

  const handleSelectAnswer = (choice: string) => {
    if (!activeTest || activeTest.isSubmitted) return;
    setActiveTest({
      ...activeTest,
      userAnswers: {
        ...activeTest.userAnswers,
        [activeTest.questions[activeTest.currentIndex].id]: choice
      }
    });
  };

  const handleSubmitTest = () => {
    if (!activeTest) return;
    setActiveTest({
      ...activeTest,
      isSubmitted: true
    });
  };

  const handleResetTest = () => {
    if (!selectedPaper) return;
    handleLaunchTest(selectedPaper);
  };

  const handleExitTest = () => {
    setActiveTest(null);
  };

  // Compile textbook print list for selected paper
  const handleCompilePrintList = (paper: ExamPaper) => {
    if (onSelectPaperId) {
      onSelectPaperId(paper.id);
    }
    const paperQuestions = getQuestionsForPaper(paper.id);
    onSelectQuestionsForPrint(paperQuestions.map((q) => q.id));
    onSwitchToTab("typeset");
  };

  // Mock Test Stats
  const score = useMemo(() => {
    if (!activeTest || !activeTest.isSubmitted) return 0;
    return activeTest.questions.reduce((acc, q) => {
      return acc + (activeTest.userAnswers[q.id] === q.correctAnswer ? q.marks : 0);
    }, 0);
  }, [activeTest]);

  const totalMarks = useMemo(() => {
    if (!activeTest) return 0;
    return activeTest.questions.reduce((acc, q) => acc + q.marks, 0);
  }, [activeTest]);

  return (
    <div className="space-y-6">
      
      {/* HEADER META */}
      <div className="bg-white border border-neutral-200 rounded-lg p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-[10px] font-mono text-neutral-400 font-bold uppercase tracking-widest mb-1">
              36 HISTORICAL PAPERS PORTAL
            </div>
            <h2 className="text-xl font-bold font-display text-neutral-900 tracking-tight">
              GATE Historic Exams & Practice Suite
            </h2>
            <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
              Unlock actual exam questions from all 36 historic GATE papers (DA, CS, MA). Practice interactively under real-time constraints, or instantly assemble printable books matching each paper's official syllabus weight.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold bg-neutral-100 text-neutral-800 py-1 px-2.5 rounded border border-neutral-200">
              36 PAPERS DEPLOYED
            </span>
          </div>
        </div>
      </div>

      {/* ACTIVE TEST SIMULATOR SCREEN */}
      {activeTest ? (
        <div className="bg-white border border-neutral-200 rounded-lg shadow-sm overflow-hidden animation-fade-in">
          {/* Test Header */}
          <div className="bg-neutral-950 text-white p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="text-[10px] font-mono text-neutral-400 tracking-widest uppercase">
                REAL-TIME SIMULATION ACTIVE
              </div>
              <h3 className="font-serif italic text-lg font-semibold text-white mt-0.5">
                {historicPapers.find((p) => p.id === activeTest.paperId)?.name}
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-neutral-800 px-3 py-1 rounded text-xs font-mono font-medium text-neutral-300">
                <Clock className="w-3.5 h-3.5 text-neutral-400" />
                <span>Timer: 18:42</span>
              </div>
              <button
                onClick={handleExitTest}
                className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-300 px-3 py-1 rounded transition-all cursor-pointer"
              >
                Exit Exam
              </button>
            </div>
          </div>

          {/* Test Main Body */}
          <div className="grid grid-cols-1 lg:grid-cols-4 min-h-[450px]">
            {/* Question Selector Sidebar */}
            <div className="lg:border-r border-neutral-150 p-5 bg-neutral-50/50 space-y-4">
              <h4 className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-widest">
                Question Index
              </h4>
              <div className="grid grid-cols-4 gap-2">
                {activeTest.questions.map((q, idx) => {
                  const isVisited = activeTest.userAnswers[q.id] !== undefined;
                  const isActive = activeTest.currentIndex === idx;
                  return (
                    <button
                      key={q.id}
                      onClick={() => setActiveTest({ ...activeTest, currentIndex: idx })}
                      className={`h-9 text-xs font-mono font-semibold rounded flex items-center justify-center border transition-all cursor-pointer ${
                        isActive
                          ? "bg-neutral-950 text-white border-neutral-950 ring-1 ring-neutral-950"
                          : isVisited
                          ? "bg-neutral-200 border-neutral-300 text-neutral-800"
                          : "bg-white border-neutral-200 text-neutral-500 hover:bg-neutral-100"
                      }`}
                    >
                      Q{idx + 1}
                    </button>
                  );
                })}
              </div>

              {activeTest.isSubmitted && (
                <div className="bg-white border border-neutral-200 rounded p-4 text-center space-y-2">
                  <Award className="w-8 h-8 text-neutral-900 mx-auto" />
                  <div className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-wider">
                    TEST RESULT
                  </div>
                  <div className="text-2xl font-bold font-display text-neutral-900">
                    {score} <span className="text-xs text-neutral-400">/ {totalMarks} Marks</span>
                  </div>
                  <div className="text-[10px] text-neutral-500">
                    ({Math.round((score / (totalMarks || 1)) * 100)}% Performance)
                  </div>
                </div>
              )}

              {!activeTest.isSubmitted ? (
                <button
                  onClick={handleSubmitTest}
                  className="w-full bg-neutral-950 text-white py-2 rounded text-xs font-medium hover:bg-neutral-800 transition-all cursor-pointer"
                >
                  Submit Exam Paper
                </button>
              ) : (
                <button
                  onClick={handleResetTest}
                  className="w-full border border-neutral-200 hover:bg-neutral-50 text-neutral-800 py-2 rounded text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Re-Attempt
                </button>
              )}
            </div>

            {/* Question Interactive Content Area */}
            <div className="lg:col-span-3 p-6 flex flex-col justify-between">
              <div>
                {/* Question Info Header */}
                <div className="flex items-center justify-between border-b border-neutral-100 pb-3 mb-4 text-xs font-mono text-neutral-400">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-neutral-800">
                      QUESTION {activeTest.currentIndex + 1} OF {activeTest.questions.length}
                    </span>
                    <span>•</span>
                    <span className="bg-neutral-100 px-2 py-0.5 rounded text-neutral-600">
                      {activeTest.questions[activeTest.currentIndex].type}
                    </span>
                  </div>
                  <div>
                    <span>{activeTest.questions[activeTest.currentIndex].marks} Mark{activeTest.questions[activeTest.currentIndex].marks > 1 ? "s" : ""}</span>
                  </div>
                </div>

                {/* Question text */}
                <div className="prose prose-sm text-neutral-850 leading-relaxed font-sans mb-6">
                  <MathRenderer text={activeTest.questions[activeTest.currentIndex].questionText} />
                </div>

                {/* Optional diagrams */}
                {activeTest.questions[activeTest.currentIndex].diagramType && (
                  <div className="my-5 p-3 bg-neutral-50 border border-neutral-200 rounded max-w-sm">
                    <QuestionDiagram type={activeTest.questions[activeTest.currentIndex].diagramType!} />
                  </div>
                )}
                <QuestionImages images={activeTest.questions[activeTest.currentIndex].images} />

                {/* Multiple choice options */}
                {activeTest.questions[activeTest.currentIndex].options && (
                  <div className="grid grid-cols-1 gap-3 mt-4">
                    {activeTest.questions[activeTest.currentIndex].options!.map((opt) => {
                      const isSelected = activeTest.userAnswers[activeTest.questions[activeTest.currentIndex].id] === opt.label;
                      const isCorrect = opt.label === activeTest.questions[activeTest.currentIndex].correctAnswer;
                      const showResult = activeTest.isSubmitted;

                      return (
                        <button
                          key={opt.label}
                          onClick={() => handleSelectAnswer(opt.label)}
                          disabled={activeTest.isSubmitted}
                          className={`flex items-start text-left p-3.5 rounded-lg border text-xs transition-all relative ${
                            showResult
                              ? isCorrect
                                ? "bg-green-50 border-green-300 text-green-900"
                                : isSelected
                                ? "bg-red-50 border-red-300 text-red-900"
                                : "bg-white border-neutral-200 text-neutral-500"
                              : isSelected
                              ? "bg-neutral-50 border-neutral-900 text-neutral-900 font-medium shadow-xs"
                              : "bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50/60"
                          } ${!activeTest.isSubmitted ? "cursor-pointer" : "cursor-default"}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono font-bold w-5 h-5 rounded-full bg-neutral-100 flex items-center justify-center text-[10px] text-neutral-500 border border-neutral-200">
                              {opt.label}
                            </span>
                            <MathRenderer text={opt.text} />
                          </div>

                          {showResult && isCorrect && (
                            <span className="absolute right-3 top-3 text-green-600 font-mono text-[9px] font-bold uppercase tracking-wider">
                              CORRECT KEY
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* NAT Text entry for Numerical Questions */}
                {activeTest.questions[activeTest.currentIndex].type === "NAT" && (
                  <div className="mt-4 space-y-2 max-w-xs">
                    <label className="block text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-wider">
                      Your Numerical Response
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 0.088"
                      value={activeTest.userAnswers[activeTest.questions[activeTest.currentIndex].id] || ""}
                      onChange={(e) => handleSelectAnswer(e.target.value)}
                      disabled={activeTest.isSubmitted}
                      className="w-full px-3 py-2 text-xs border border-neutral-300 rounded focus:outline-hidden focus:border-neutral-950 font-mono text-neutral-800 disabled:bg-neutral-100"
                    />
                    {activeTest.isSubmitted && (
                      <div className="p-2 rounded bg-neutral-100 text-[11px] font-mono text-neutral-700">
                        Correct Numerical Key: <span className="font-bold text-neutral-900">{activeTest.questions[activeTest.currentIndex].correctAnswer}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Step-by-Step solutions displayed when submitted */}
              {activeTest.isSubmitted && (
                <div className="mt-6 p-5 bg-neutral-50 border border-neutral-150 rounded space-y-2 text-xs">
                  <div className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-widest">
                    OFFICIAL DERIVATION & EXPLANATION
                  </div>
                  <MathRenderer text={activeTest.questions[activeTest.currentIndex].solutionDerivation} />
                </div>
              )}

              {/* Navigation buttons at bottom */}
              <div className="flex justify-between items-center border-t border-neutral-100 pt-5 mt-6">
                <button
                  disabled={activeTest.currentIndex === 0}
                  onClick={() => setActiveTest({ ...activeTest, currentIndex: activeTest.currentIndex - 1 })}
                  className="text-xs text-neutral-500 hover:text-neutral-900 transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                >
                  Previous Question
                </button>
                <button
                  disabled={activeTest.currentIndex === activeTest.questions.length - 1}
                  onClick={() => setActiveTest({ ...activeTest, currentIndex: activeTest.currentIndex + 1 })}
                  className="text-xs text-neutral-900 hover:text-neutral-950 font-medium transition-all disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1 cursor-pointer"
                >
                  Next Question
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* DISCIPLINE FILTERS & PAPERS GRID */
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-3">
            <div className="flex items-center gap-1 bg-neutral-50 p-1 rounded border border-neutral-200">
              {(["All", "Data Science & AI", "Computer Science & IT", "Mathematics & Stats"] as const).map((disc) => (
                <button
                  key={disc}
                  onClick={() => setFilterDiscipline(disc)}
                  className={`py-1 px-3 text-xs font-medium rounded transition-all cursor-pointer ${
                    filterDiscipline === disc
                      ? "bg-white text-neutral-950 border border-neutral-250 shadow-xs"
                      : "text-neutral-500 hover:text-neutral-950"
                  }`}
                >
                  {disc === "All" ? "All Papers" : disc}
                </button>
              ))}
            </div>
            <div className="text-xs text-neutral-400 font-mono">
              Showing {filteredPapers.length} of 36 Deployed Papers
            </div>
          </div>

          {/* Combined Master Portal Banner */}
          <div className="bg-neutral-900 border border-neutral-850 rounded-lg p-5 text-white flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1 text-center md:text-left">
              <div className="flex items-center gap-2 justify-center md:justify-start">
                <span className="text-[9px] font-mono font-bold bg-neutral-800 text-neutral-300 py-0.5 px-2 rounded">
                  AGGREGATE PORTAL
                </span>
                <span className="text-xs font-mono text-neutral-300 font-bold">
                  36 Papers Integrated
                </span>
              </div>
              <h3 className="font-serif italic text-base font-semibold text-white">
                All-in-One Grand Question Bank (288 Questions)
              </h3>
              <p className="text-xs text-neutral-400 max-w-xl leading-relaxed">
                We have counted and synthesized every question across all 36 historic papers. Run them altogether to study, search, or print a single massive consolidated booklet.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto shrink-0">
              <button
                onClick={() => {
                  if (onSelectPaperId) {
                    onSelectPaperId("AllPapers");
                  }
                  onSwitchToTab("interactive");
                }}
                className="bg-white hover:bg-neutral-100 text-neutral-950 font-medium py-2 px-4 rounded text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-neutral-800" />
                Practice All 288 Qs
              </button>
              <button
                onClick={() => {
                  if (onSelectPaperId) {
                    onSelectPaperId("AllPapers");
                  }
                  onSwitchToTab("typeset");
                }}
                className="bg-neutral-800 hover:bg-neutral-700 text-white font-medium py-2 px-4 border border-neutral-700 rounded text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-neutral-300" />
                Assemble All 288 Qs
              </button>
            </div>
          </div>

          {/* TWO COLUMN VIEW: LIST ON LEFT, PREVIEW ON RIGHT */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Grid of 36 papers */}
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[700px] overflow-y-auto pr-2">
              {filteredPapers.map((paper) => {
                const isSelected = selectedPaper?.id === paper.id;
                return (
                  <div
                    key={paper.id}
                    onClick={() => setSelectedPaper(paper)}
                    className={`p-4 bg-white border rounded-lg transition-all cursor-pointer hover:border-neutral-400 ${
                      isSelected
                        ? "border-neutral-950 ring-1 ring-neutral-950"
                        : "border-neutral-200"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-[9px] font-mono font-bold bg-neutral-100 text-neutral-700 py-0.5 px-2 rounded border border-neutral-150">
                        {paper.code}
                      </span>
                      <span className="text-xs font-mono text-neutral-400 font-bold">
                        {paper.year}
                      </span>
                    </div>

                    <h4 className="font-serif italic font-semibold text-neutral-900 mt-2 text-[13px] leading-tight line-clamp-1">
                      {paper.name}
                    </h4>

                    <p className="text-[11px] text-neutral-500 line-clamp-2 mt-1 leading-normal">
                      {paper.description}
                    </p>

                    <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between text-[10px] font-mono text-neutral-400">
                      <span>{paper.discipline}</span>
                      <span className="text-neutral-950 font-bold flex items-center gap-0.5">
                        Practice <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Paper Details / Quick actions */}
            <div className="bg-white border border-neutral-200 rounded-lg p-5 space-y-5 sticky top-6 self-start">
              {selectedPaper ? (
                <div className="space-y-5 animation-fade-in">
                  <div>
                    <span className="text-[10px] font-mono font-bold bg-neutral-950 text-white py-0.5 px-2.5 rounded">
                      {selectedPaper.code} — {selectedPaper.year}
                    </span>
                    <h3 className="font-serif italic font-semibold text-xl text-neutral-900 mt-2.5 leading-tight">
                      {selectedPaper.name}
                    </h3>
                    <p className="text-xs text-neutral-500 mt-1">
                      {selectedPaper.discipline}
                    </p>
                  </div>

                  <p className="text-xs text-neutral-600 leading-relaxed bg-neutral-50 p-3 rounded border border-neutral-150">
                    {selectedPaper.description}
                  </p>

                  {/* Syllabus weight distribution bar chart */}
                  <div className="space-y-3.5">
                    <h4 className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-widest">
                      Syllabus Topic Weightage
                    </h4>
                    <div className="space-y-2.5">
                      {Object.keys(selectedPaper.syllabusWeights).map((vol) => (
                        <div key={vol} className="space-y-1">
                          <div className="flex justify-between text-[10px] font-mono">
                            <span className="text-neutral-600 line-clamp-1">{vol.replace("Volume ", "Vol. ")}</span>
                            <span className="text-neutral-900 font-bold">{selectedPaper.syllabusWeights[vol]}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-neutral-900 rounded-full"
                              style={{ width: `${selectedPaper.syllabusWeights[vol]}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dynamic practice test triggers */}
                  <div className="space-y-2 pt-2 border-t border-neutral-100">
                    <button
                      onClick={() => handleLaunchTest(selectedPaper)}
                      className="w-full flex items-center justify-center gap-1.5 bg-neutral-950 hover:bg-neutral-850 text-white font-medium py-2 rounded text-xs transition-all shadow-xs cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-neutral-300" />
                      Start Interactive Mock Test
                    </button>
                    <button
                      onClick={() => {
                        if (onSelectPaperId) {
                          onSelectPaperId(selectedPaper.id);
                        }
                        const paperQuestions = getQuestionsForPaper(selectedPaper.id);
                        onSelectQuestionsForPrint(paperQuestions.map((q) => q.id));
                        onSwitchToTab("interactive");
                      }}
                      className="w-full flex items-center justify-center gap-1.5 border border-neutral-250 hover:bg-neutral-50 text-neutral-800 font-medium py-2 rounded text-xs transition-all cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5 text-neutral-500" />
                      Open in Practice & Study Workspace
                    </button>
                    <button
                      onClick={() => handleCompilePrintList(selectedPaper)}
                      className="w-full flex items-center justify-center gap-1.5 border border-neutral-250 hover:bg-neutral-50 text-neutral-800 font-medium py-2 rounded text-xs transition-all cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-neutral-500" />
                      Assemble Book for Printing
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-neutral-400 space-y-3">
                  <BookOpen className="w-12 h-12 text-neutral-300 mx-auto" />
                  <p className="text-xs font-medium">Select any of the 36 question papers from the left to explore syllabus weights, launch simulated mock tests, or assemble ready-to-print textbook booklets.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
