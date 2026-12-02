import React, { useState } from "react";
import { FileUp, Sparkles, Trash2, Download, Loader2, AlertTriangle, Plus, ImagePlus, X } from "lucide-react";
import type { Question } from "../data/questions";
import { extractPdf } from "../lib/pdfExtract";
import {
  dropRepeatedLines,
  dropFigureText,
  parseQuestions,
  attachFigures,
  draftToQuestion,
  DraftQuestion,
} from "../lib/pdfParse";
import { SUBJECTS, TAXONOMY, UNCATEGORIZED } from "../lib/taxonomy";

interface PdfImporterProps {
  imported: Question[]; // questions already saved in the bank
  onAdd: (questions: Question[]) => void | Promise<void>;
  onClearAll: () => void | Promise<void>;
}

const BATCH_SIZE = 10; // questions per AI request
const MAX_BATCH_CHARS = 2_500_000; // keep each request well under Vercel's 4.5 MB body limit

type AiLabel = {
  id: string;
  subject: string;
  topic: string;
  difficulty: number;
  type: DraftQuestion["type"];
  marks: number;
};

/** Split drafts into AI requests: at most BATCH_SIZE questions and MAX_BATCH_CHARS of image data each. */
function makeBatches(list: DraftQuestion[]): DraftQuestion[][] {
  const batches: DraftQuestion[][] = [];
  let cur: DraftQuestion[] = [];
  let size = 0;
  for (const d of list) {
    const imgs = d.thumbs.slice(0, 2);
    const n = imgs.reduce((a, t) => a + t.length, 0) + d.questionText.length;
    if (cur.length > 0 && (cur.length >= BATCH_SIZE || size + n > MAX_BATCH_CHARS)) {
      batches.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(d);
    size += n;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

/** Read an image file, downscale it and return it as a JPEG data URL (full size + small AI thumbnail). */
async function imageFileToDataUrls(file: File): Promise<{ full: string; thumb: string }> {
  const bmp = await createImageBitmap(file);
  const render = (maxSide: number, quality: number) => {
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", quality);
  };
  const out = { full: render(900, 0.88), thumb: render(560, 0.6) };
  bmp.close?.();
  return out;
}

export const PdfImporter: React.FC<PdfImporterProps> = ({ imported, onAdd, onClearAll }) => {
  const [drafts, setDrafts] = useState<DraftQuestion[]>([]);
  const [yearInput, setYearInput] = useState("");
  const [autoAi, setAutoAi] = useState(true);
  const [busy, setBusy] = useState<null | "extract" | "categorize">(null);
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState<{ kind: "info" | "error"; text: string } | null>(null);

  const update = (id: string, patch: Partial<DraftQuestion>) =>
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  /* ---------------- AI labels: subject / topic / difficulty / type / marks ---------------- */
  /** Returns a human-readable summary. Works on the list it is given, so it can run right after extraction. */
  const runCategorize = async (todo: DraftQuestion[]): Promise<{ done: number; failed: number; error?: string }> => {
    let done = 0;
    let failed = 0;
    let error: string | undefined;
    const batches = makeBatches(todo);
    let processed = 0;

    for (const batch of batches) {
      setProgress(`AI is labelling questions… ${processed} of ${todo.length}`);
      try {
        const res = await fetch("/api/categorize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questions: batch.map((d) => ({
              id: d.id,
              qNo: d.qNo,
              marks: d.marks,
              marksFromHeader: d.marksFromHeader,
              type: d.type,
              questionText: d.questionText,
              options: d.options.map((o) => `(${o.label}) ${o.text}`),
              images: d.thumbs.slice(0, 2),
            })),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg =
            res.status === 404
              ? "The /api/categorize route was not found. Run the app with `npm run dev` (it now serves /api) or `vercel dev`."
              : data?.error || `Server returned ${res.status}`;
          // A missing route / missing key will fail every batch the same way, so stop early.
          if (res.status === 404 || res.status === 500) {
            error = msg;
            failed += todo.length - processed;
            break;
          }
          throw new Error(msg);
        }

        const byId = new Map<string, AiLabel>((data.results as AiLabel[]).map((r) => [r.id, r]));
        setDrafts((prev) =>
          prev.map((d) => {
            const r = byId.get(d.id);
            return r
              ? {
                  ...d,
                  subject: r.subject,
                  topic: r.topic,
                  difficulty: r.difficulty,
                  type: r.type,
                  marks: r.marks,
                  categorized: true,
                }
              : d;
          })
        );
        done += byId.size;
        failed += (data.failed as string[]).length;
      } catch (e: any) {
        error = error ?? e?.message ?? "Categorization failed";
        failed += batch.length;
      }
      processed += batch.length;
    }
    return { done, failed, error };
  };

  const categorizeAll = async () => {
    const todo = drafts.filter((d) => !d.categorized);
    if (todo.length === 0) return;
    setBusy("categorize");
    setMessage(null);
    const r = await runCategorize(todo);
    setBusy(null);
    setProgress("");
    setMessage(summary(r));
  };

  const summary = (r: { done: number; failed: number; error?: string }) =>
    r.failed || r.error
      ? ({
          kind: "error",
          text: `AI labelled ${r.done}. ${r.failed} could not be labelled${r.error ? ` (${r.error})` : ""}. Click "Categorize with AI" to retry them.`,
        } as const)
      : ({ kind: "info", text: `AI labelled ${r.done} questions (subject, topic, difficulty, type, marks). You can still change any label below.` } as const);

  /* ---------------- 1. PDFs -> draft questions (all in the browser) ---------------- */
  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy("extract");
    setMessage(null);
    const found: DraftQuestion[] = [];
    const problems: string[] = [];

    for (const file of Array.from(files)) {
      try {
        setProgress(`Reading ${file.name} (text + figures)…`);
        const { pages, figures } = await extractPdf(file);
        const lines = dropFigureText(dropRepeatedLines(pages), figures);
        const year = yearInput.trim() || file.name.match(/(?:19|20)\d{2}/)?.[0] || "Unknown";
        const parsed = attachFigures(parseQuestions(lines, { year, source: file.name }), figures);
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

    const withFigures = found.filter((d) => d.images.length > 0).length;
    const base = `Extracted ${found.length} questions${withFigures ? `, ${withFigures} with figures` : ""}.`;

    if (autoAi && found.length > 0) {
      setBusy("categorize");
      const r = await runCategorize(found);
      const s = summary(r);
      setMessage({ kind: problems.length || s.kind === "error" ? "error" : "info", text: [base, ...problems, s.text].join(" • ") });
    } else {
      setMessage(
        problems.length
          ? { kind: "error", text: problems.join(" • ") }
          : { kind: "info", text: `${base} Review them, then categorize.` }
      );
    }
    setBusy(null);
    setProgress("");
  };

  /* ---------------- Figures: remove a wrong crop / add one the detector missed ---------------- */
  const removeImage = (id: string, idx: number) =>
    setDrafts((prev) =>
      prev.map((d) =>
        d.id === id
          ? { ...d, images: d.images.filter((_, i) => i !== idx), thumbs: d.thumbs.filter((_, i) => i !== idx) }
          : d
      )
    );

  const addImages = async (id: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const made = await Promise.all(Array.from(files).map(imageFileToDataUrls));
      setDrafts((prev) =>
        prev.map((d) =>
          d.id === id
            ? { ...d, images: [...d.images, ...made.map((m) => m.full)], thumbs: [...d.thumbs, ...made.map((m) => m.thumb)] }
            : d
        )
      );
    } catch {
      setMessage({ kind: "error", text: "That image could not be read." });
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
            Questions are extracted from your PDFs in the browser, exactly as written, and diagrams, graphs and tables
            are cropped out as images. Right after import, Gemini labels each question with a subject, topic,
            difficulty, type (MCQ/MSQ/NAT) and marks. It looks at the figures too, and is never asked to rewrite or
            solve anything.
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

        <label className="flex items-center gap-2 text-xs text-neutral-600 cursor-pointer select-none">
          <input type="checkbox" checked={autoAi} onChange={(e) => setAutoAi(e.target.checked)} />
          Auto-label with AI right after import
        </label>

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
          Works with text-based PDFs. Equations are extracted as plain text, so check maths-heavy questions in the review
          list. Figures are detected automatically; if one is missed or wrong, remove it or add an image on that
          question. Scanned PDFs need OCR first.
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
                onClick={categorizeAll}
                disabled={busy !== null || uncategorizedCount === 0}
                className="flex items-center gap-2 bg-neutral-950 text-white text-xs font-medium py-2 px-4 rounded disabled:opacity-40 cursor-pointer"
              >
                {busy === "categorize" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Categorize with AI ({uncategorizedCount})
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
                  <select
                    value={d.type}
                    onChange={(e) => update(d.id, { type: e.target.value as DraftQuestion["type"] })}
                    className="border border-neutral-200 rounded px-1 py-0.5 bg-neutral-100"
                  >
                    <option value="MCQ">MCQ</option>
                    <option value="MSQ">MSQ</option>
                    <option value="NAT">NAT</option>
                  </select>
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

              <div className="flex flex-wrap items-start gap-2">
                {d.images.map((src, i) => (
                  <div key={i} className="relative border border-neutral-200 rounded p-1 bg-neutral-50">
                    <img src={src} alt={`Figure ${i + 1}`} className="max-h-40 max-w-full" />
                    <button
                      onClick={() => removeImage(d.id, i)}
                      className="absolute top-1 right-1 bg-white border border-neutral-300 rounded-full p-0.5 text-neutral-500 hover:text-red-600 cursor-pointer"
                      title="Remove this image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                <label className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-500 hover:text-neutral-900 border border-dashed border-neutral-300 rounded px-2 py-1.5 cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  Add image
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      addImages(d.id, e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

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
