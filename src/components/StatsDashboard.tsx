import React from "react";
import { Question } from "../data/questions";
import { BookOpen, Award, Clock, Star } from "lucide-react";

interface StatsDashboardProps {
  questions: Question[];
}

export const StatsDashboard: React.FC<StatsDashboardProps> = ({ questions }) => {
  const totalQuestions = questions.length;
  const gaCount = questions.filter((q) => q.subject === "Volume I — General Aptitude").length;
  const coreCount = totalQuestions - gaCount;

  const avgDifficulty = totalQuestions
    ? (questions.reduce((acc, q) => acc + q.difficulty, 0) / totalQuestions).toFixed(1)
    : "0.0";

  const totalMarks = questions.reduce((acc, q) => acc + q.marks, 0);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 no-print animate-fade-in">
      <div className="bg-white border border-neutral-200 rounded-lg p-4 flex items-center gap-4 transition-all hover:border-neutral-400">
        <div className="p-2.5 bg-neutral-50 border border-neutral-150 text-neutral-800 rounded">
          <BookOpen className="w-4 h-4" />
        </div>
        <div>
          <div className="text-[10px] text-neutral-400 font-mono tracking-wider uppercase">TOTAL QUESTIONS</div>
          <div className="text-xl font-bold font-display text-neutral-900">{totalQuestions.toLocaleString()}</div>
          <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
            {gaCount.toLocaleString()} GA • {coreCount.toLocaleString()} Core Subject
          </div>
        </div>
      </div>

      <div className="bg-white border border-neutral-200 rounded-lg p-4 flex items-center gap-4 transition-all hover:border-neutral-400">
        <div className="p-2.5 bg-neutral-50 border border-neutral-150 text-neutral-800 rounded">
          <Award className="w-4 h-4" />
        </div>
        <div>
          <div className="text-[10px] text-neutral-400 font-mono tracking-wider uppercase">TOTAL MARKS</div>
          <div className="text-xl font-bold font-display text-neutral-900">{totalMarks.toLocaleString()}</div>
          <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
            Avg: {(totalMarks / (totalQuestions || 1)).toFixed(1)} Marks / Q
          </div>
        </div>
      </div>

      <div className="bg-white border border-neutral-200 rounded-lg p-4 flex items-center gap-4 transition-all hover:border-neutral-400">
        <div className="p-2.5 bg-neutral-50 border border-neutral-150 text-neutral-800 rounded">
          <Star className="w-4 h-4" />
        </div>
        <div>
          <div className="text-[10px] text-neutral-400 font-mono tracking-wider uppercase">AVG DIFFICULTY</div>
          <div className="text-xl font-bold font-display text-neutral-900">{avgDifficulty} / 5.0</div>
          <div className="text-[10px] text-neutral-800 font-mono mt-0.5 flex items-center gap-1">
            {Array.from({ length: Math.round(Number(avgDifficulty)) }).map((_, i) => (
              <span key={i} className="text-neutral-800">★</span>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-neutral-200 rounded-lg p-4 flex items-center gap-4 transition-all hover:border-neutral-400">
        <div className="p-2.5 bg-neutral-50 border border-neutral-150 text-neutral-800 rounded">
          <Clock className="w-4 h-4" />
        </div>
        <div>
          <div className="text-[10px] text-neutral-400 font-mono tracking-wider uppercase">EST. TEST TIME</div>
          <div className="text-xl font-bold font-display text-neutral-900">
            {totalQuestions > 200 ? "78 Hours" : `${totalQuestions * 3} Mins`}
          </div>
          <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
            {totalQuestions > 200 ? "Equivalent to full curriculum" : "Based on ~3 min / Q"}
          </div>
        </div>
      </div>
    </div>
  );
};
