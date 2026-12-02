import React, { useState } from "react";
import { FileUp, Sparkles, Trash2, Download, Loader2, AlertTriangle, Plus } from "lucide-react";
import type { Question } from "../data/questions";
import { extractPdfPages } from "../lib/pdfExtract";
import { dropRepeatedLines, parseQuestions, draftToQuestion, DraftQuestion } from "../lib/pdfParse";
import { SUBJECTS, TAXONOMY, UNCATEGORIZED } from "../lib/taxonomy";

interface PdfImporterProps {
  imported: Question[]; // questions already saved in the bank
  onAdd: (questions: Question[]) => void;
  onClearAll: () => void;
}

const BATCH_SIZE = 20;

export const PdfImporter: React.FC<PdfImporterProps> = ({ imported, onAdd, onClearAll }) => {
  const [drafts, setDrafts] = useState<DraftQuestion[]>([]);
  const [yearInput, setYearInput] = useState("");
  const [busy, setBusy] = useState<null | "extract" | "categorize">(null);
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState<{ kind: "info" | "error"; text: string } | null>(null);

  const update = (id: string, patch: Partial<DraftQuestion>) =>
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  /* ---------------- 1. PDFs -> draft questions (all in the browser) ---------------- */
  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy("extract");
    setMessage(null);
    const found: DraftQuestion[] = [];
    const problems: string[] = [];

    for (const file of Array.from(files)) {
      try {
        setProgress(`Reading ${file.name}…`);
        const pages = await extractPdfPages(file);
        const lines = dropRepeatedLines(pages);
        const year = yearInput.trim() || file.name.match(/(?:19|20)\d{2}/)?.[0] || "Unknown";
        const parsed = parseQuestions(lines, { year, source: file.name });
        if (parsed.length === 0) problems.push(`${file.name}: no questions detected (scanned or image-only PDF?)`);
        found.push(...parsed);
      } catch (e: any) {
        problems.push(`${file.name}: ${e?.message || "could not be read"}`);
      }
    }

    setDrafts((prev) => {
      const map = new Map(prev.map((d) => [d.id, d]));
      found.forEach((d) => map.set(d.id, d));
      return Array.from(map.values());
    });
    setBusy(null);
    setProgress("");
    setMessage(
      problems.length
        ? { kind: "error", text: problems.join(" • ") }
        : { kind: "info", text: `Extracted ${found.length} questions. Review them, then categorize.` }
    );
  };

  /* ---------------- 2. Gemini labels only: subject / topic / difficulty ---------------- */
  const categorize = async () => {
    const todo = drafts.filter((d) => !d.categorized);
    if (todo.length === 0) return;
    setBusy("categorize");
    setMessage(null);
    let done = 0;
    let failedTotal = 0;

    try {
      for (let i = 0; i < todo.length; i += BATCH_SIZE) {
        const batch = todo.slice(i, i + BATCH_SIZE);
        setProgress(`Categorizing ${Math.min(i + BATCH_SIZE, todo.length)} of ${todo.length}…`);

        const res = await fetch("/api/categorize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questions: batch.map((d) => ({
              id: d.id,
              marks: d.marks,
              type: d.type,
              questionText: d.questionText,
              options: d.options.map((o) => `(${o.label}) ${o.text}`),
            })),
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || `Server returned ${res.status}`);

        const byId = new Map<string, { subject: string; topic: string; difficulty: number }>(
          (data.results as any[]).map((r) => [r.id, r])
        );
        setDrafts((prev) =>
          prev.map((d) => {
            const r = byId.get(d.id);
            return r
              ? { ...d, subject: r.subject, topic: r.topic, difficulty: r.difficulty, categorized: true }
              : d;
          })
        );
        done += byId.size;
        failedTotal += (data.failed as string[]).length;
      }
      setMessage({
        kind: failedTotal ? "error" : "info",
        text: failedTotal
          ? `Categorized ${done}. ${failedTotal} could not be labelled; click Categorize again to retry them.`
          : `Categorized ${done} questions. You can still change any label below.`,
      });
    } catch (e: any) {
      setMessage({
        kind: "error",
        text: `${e?.message || "Categorization failed"}. (Locally, the /api route needs "vercel dev" plus GEMINI_API_KEY.)`,
      });
    } finally {
      setBusy(null);
      setProgress("");
    }
  };

  /* ---------------- 3. Save to bank ---------------- */
  const addToBank = () => {
    if (drafts.length === 0) return;
    const uncategorized = drafts.filter((d) => !d.categorized).length;
    if (uncategorized > 0 && !window.confirm(`${uncategorized} question(s) are not categorized yet. Add them anyway?`)) {
      return;
    }
    onAdd(drafts.map(draftToQuestion));
    setDrafts([]);
    setMessage({ kind: "info", text: `Added ${drafts.length} questions to the bank. Pick "Imported PYQs" in Paper Mode to use them.` });
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(imported, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "imported-pyq.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const uncategorizedCount = drafts.filter((d) => !d.categorized).length;

  return (
    <div className="space-y-6">
      {/* Upload */}
      <div className="bg-white border border-neutral-200 rounded-lg p-6 space-y-4">
        <div>
          <div className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-widest mb-1">
            PREVIOUS-YEAR PAPERS
          </div>
          <h2 className="text-xl font-bold font-display text-neutral-900">Import questions from PDF</h2>
          <p className="text-xs text-neutral-500 mt-1 leading-relaxed max-w-2xl">
            Questions are extracted from your PDFs in the browser, exactly as written. Gemini is only asked to label each
            one with a subject, topic and difficulty; it never sees a request to rewrite or solve anything.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-mono text-neutral-500">
            Year (optional)
            <input
              value={yearInput}
              onChange={(e) => setYearInput(e.target.value)}
              placeholder="auto from file name"
              className="block mt-1 w-40 py-1.5 px-2 text-xs border border-neutral-200 rounded"
            />
          </label>

          <label className="flex items-center gap-2 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium py-2.5 px-4 rounded cursor-pointer">
            {busy === "extract" ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
            Choose PDF(s)
            <input
              type="file"
              accept="application/pdf"
              multiple
              className="hidden"
              disabled={busy !== null}
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {progress && <div className="text-xs font-mono text-neutral-500">{progress}</div>}
        {message && (
          <div
            className={`text-xs p-3 rounded border ${
              message.kind === "error"
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-neutral-50 border-neutral-200 text-neutral-700"
            }`}
          >
            {message.text}
          </div>
        )}
        <p className="text-[11px] text-neutral-400 leading-relaxed">
          Works with text-based PDFs. Equations are extracted as plain text, and diagrams are not captured, so check
          maths-heavy questions in the review list. Scanned PDFs need OCR first.
        </p>
      </div>

      {/* Review list */}
      {drafts.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-neutral-200 rounded-lg p-4">
            <div className="text-xs font-mono text-neutral-600">
              {drafts.length} extracted • {drafts.length - uncategorizedCount} categorized
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={categorize}
                disabled={busy !== null || uncategorizedCount === 0}
                className="flex items-center gap-2 bg-neutral-950 text-white text-xs font-medium py-2 px-4 rounded disabled:opacity-40 cursor-pointer"
              >
                {busy === "categorize" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Categorize with Gemini ({uncategorizedCount})
              </button>
              <button
                onClick={addToBank}
                disabled={busy !== null}
                className="flex items-center gap-2 border border-neutral-300 text-neutral-900 text-xs font-medium py-2 px-4 rounded hover:bg-neutral-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add {drafts.length} to bank
              </button>
              <button
                onClick={() => setDrafts([])}
                className="text-xs text-neutral-500 hover:text-neutral-900 px-2 cursor-pointer"
              >
                Discard all
              </button>
            </div>
          </div>

          {drafts.map((d) => (
            <div key={d.id} className="bg-white border border-neutral-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-neutral-500">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-neutral-800">
                    {d.year} • {d.qNo}
                  </span>
                  <span className="bg-neutral-100 px-1.5 py-0.5 rounded">{d.type}</span>
                  <select
                    value={d.marks}
                    onChange={(e) => update(d.id, { marks: Number(e.target.value) })}
                    className="border border-neutral-200 rounded px-1 py-0.5"
                  >
                    <option value={1}>1 mark</option>
                    <option value={2}>2 marks</option>
                  </select>
                  <span className="text-neutral-400 truncate max-w-[180px]">{d.source}</span>
                  {d.needsReview && (
                    <span className="flex items-center gap-1 text-amber-700">
                      <AlertTriangle className="w-3 h-3" /> check extraction
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setDrafts((prev) => prev.filter((x) => x.id !== d.id))}
                  className="text-neutral-400 hover:text-red-600 cursor-pointer"
                  title="Remove this question"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <textarea
                value={d.questionText}
                onChange={(e) => update(d.id, { questionText: e.target.value })}
                rows={3}
                className="w-full text-xs leading-relaxed border border-neutral-200 rounded p-2 font-sans"
              />

              {d.options.length > 0 && (
                <ul className="text-xs text-neutral-700 space-y-0.5 pl-1">
                  {d.options.map((o) => (
                    <li key={o.label}>
                      <span className="font-mono font-bold">({o.label})</span> {o.text}
                    </li>
                  ))}
                </ul>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
                <select
                  value={d.subject}
                  onChange={(e) =>
                    update(d.id, {
                      subject: e.target.value,
                      topic: TAXONOMY[e.target.value]?.[0] ?? UNCATEGORIZED,
                      categorized: e.target.value !== UNCATEGORIZED,
                    })
                  }
                  className="border border-neutral-200 rounded px-2 py-1.5 md:col-span-2"
                >
                  <option value={UNCATEGORIZED}>— Subject —</option>
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={d.topic}
                  onChange={(e) => update(d.id, { topic: e.target.value })}
                  disabled={!TAXONOMY[d.subject]}
                  className="border border-neutral-200 rounded px-2 py-1.5"
                >
                  {!TAXONOMY[d.subject] && <option value={UNCATEGORIZED}>— Topic —</option>}
                  {(TAXONOMY[d.subject] ?? []).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <select
                  value={d.difficulty}
                  onChange={(e) => update(d.id, { difficulty: Number(e.target.value) })}
                  className="border border-neutral-200 rounded px-2 py-1.5"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {"★".repeat(n)} ({n})
                    </option>
                  ))}
                </select>
              </div>

              <input
                value={d.correctAnswer}
                onChange={(e) => update(d.id, { correctAnswer: e.target.value })}
                placeholder="Correct answer (optional, e.g. C, A;C or 42.5), shown in the printed answer key"
                className="w-full text-xs border border-neutral-200 rounded px-2 py-1.5 font-mono"
              />
            </div>
          ))}
        </div>
      )}

      {/* Bank summary */}
      <div className="bg-white border border-neutral-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-mono text-neutral-600">
          Saved in this browser: <span className="font-bold text-neutral-900">{imported.length}</span> imported questions
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportJson}
            disabled={imported.length === 0}
            className="flex items-center gap-1.5 border border-neutral-300 text-xs font-medium py-1.5 px-3 rounded disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            onClick={() => window.confirm("Delete all imported questions from this browser?") && onClearAll()}
            disabled={imported.length === 0}
            className="flex items-center gap-1.5 border border-neutral-300 text-xs font-medium py-1.5 px-3 rounded text-red-700 disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear imported
          </button>
        </div>
      </div>
    </div>
  );
};
