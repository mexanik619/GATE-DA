import React from "react";
import { Sliders, CheckSquare, FileText, Printer, RefreshCw } from "lucide-react";

export interface PrintSettings {
  fontSize: "sm" | "base" | "lg";
  roughSpace: "none" | "sm" | "md" | "lg";
  includeKey: boolean;
  includeYear: boolean;
  includeMarks: boolean;
  includeStars: boolean;
  segregateChapters: boolean;
  chapterLimits: Record<string, number>;
}

interface PrintControlsProps {
  settings: PrintSettings;
  onChange: (settings: PrintSettings) => void;
  onPrint: () => void;
  onRefreshMath?: () => void;
}

export const PrintControls: React.FC<PrintControlsProps> = ({
  settings,
  onChange,
  onPrint,
  onRefreshMath,
}) => {
  const updateSetting = <K extends keyof PrintSettings>(key: K, value: PrintSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const isIframe = () => {
    try {
      return window.self !== window.top;
    } catch (e) {
      return true;
    }
  };

  const handlePrintClick = () => {
    if (isIframe()) {
      alert(
        "⚠️ Browser Sandbox Limitation:\n\nBecause this app is running in a sandboxed preview panel (iframe), browser security restricts direct printing.\n\nTo Print or Save as PDF:\n1. Click the 'Open in New Tab' button in the top-right corner of the preview area.\n2. In the new tab, click this 'PRINT / SAVE AS PDF' button to print or save perfectly!"
      );
    } else {
      onPrint();
    }
  };

  return (
    <div className="bg-white border border-neutral-200 rounded-lg p-5 mb-6 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3 mb-4">
          <div className="space-y-0.5">
            <h3 className="font-display font-medium text-neutral-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-neutral-600" />
              TEXTBOOK TYPESETTING & PRINT CONTROLS
            </h3>
            <p className="text-[11px] text-neutral-500 font-sans pl-6">
              To save as PDF, select <strong className="text-neutral-700">"Save as PDF"</strong> as the destination in the print dialog.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintClick}
              className="flex items-center gap-2 bg-neutral-950 hover:bg-neutral-800 text-white font-medium text-xs py-2.5 px-4 rounded transition-all shadow-xs cursor-pointer"
              title="Open the browser print dialog to print paper copies or save to a high-quality vector PDF file."
            >
              <Printer className="w-4 h-4" />
              PRINT / SAVE AS PDF
            </button>
            {onRefreshMath && (
              <button
                type="button"
                onClick={onRefreshMath}
                className="flex items-center gap-2 bg-white hover:bg-neutral-50 text-neutral-800 border border-neutral-200 font-medium text-xs py-2.5 px-4 rounded transition-all shadow-xs cursor-pointer"
                title="Re-render all KaTeX mathematical equations to ensure perfect alignment and refresh rendering in the browser"
              >
                <RefreshCw className="w-4 h-4 text-neutral-500" />
                RERENDER MATH
              </button>
            )}
          </div>
        </div>

      {isIframe() && (
        <div className="mb-5 p-4 bg-amber-50/60 border border-amber-200 text-amber-900 rounded-lg text-xs leading-relaxed space-y-1.5 animate-fade-in">
          <div className="font-bold flex items-center gap-1.5 text-amber-950 font-display">
            <span>⚠️</span> BROWSER PRINTING DETECTED IN PREVIEW (IFRAME)
          </div>
          <p className="text-amber-800 font-medium">
            Web browsers sandbox preview windows and block printing commands. For a perfect, high-resolution vector booklet copy:
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <div className="flex-1 bg-white/70 p-2.5 rounded border border-amber-100/50">
              <strong className="text-neutral-900 block mb-0.5">Step 1</strong>
              Click the <strong className="text-neutral-900">"Open in New Tab"</strong> icon at the top-right corner of the preview frame header.
            </div>
            <div className="flex-1 bg-white/70 p-2.5 rounded border border-amber-100/50">
              <strong className="text-neutral-900 block mb-0.5">Step 2</strong>
              In the new tab, click the black <strong className="text-neutral-900">"PRINT / SAVE AS PDF"</strong> button to print directly!
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-sm text-neutral-700">
        {/* Layout Options */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-mono font-medium text-neutral-400 mb-1.5 uppercase tracking-wider">
              TYPESETTING FONT SIZE
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["sm", "base", "lg"] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => updateSetting("fontSize", size)}
                  className={`py-1.5 px-3 text-xs border rounded font-medium transition-all cursor-pointer ${
                    settings.fontSize === size
                      ? "bg-neutral-950 border-neutral-950 text-white shadow-xs"
                      : "border-neutral-200 text-neutral-500 hover:bg-neutral-50"
                  }`}
                >
                  {size === "sm" ? "Small (11pt)" : size === "base" ? "Medium (12pt)" : "Large (14pt)"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-neutral-400 mb-1.5 uppercase tracking-wider">
              NAT ROUGH WORK SPACE
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(["none", "sm", "md", "lg"] as const).map((space) => (
                <button
                  key={space}
                  type="button"
                  onClick={() => updateSetting("roughSpace", space)}
                  className={`py-1.5 px-2 text-[10px] uppercase font-mono border rounded transition-all cursor-pointer ${
                    settings.roughSpace === space
                      ? "bg-neutral-950 border-neutral-950 text-white shadow-xs"
                      : "border-neutral-200 text-neutral-500 hover:bg-neutral-50"
                  }`}
                >
                  {space}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content Toggles Column 1 */}
        <div className="space-y-2.5">
          <label className="block text-xs font-mono font-medium text-neutral-400 mb-1 uppercase tracking-wider">
            DOCUMENT OPTIONS
          </label>
          
          <label className="flex items-center gap-3 cursor-pointer select-none text-xs">
            <input
              type="checkbox"
              checked={settings.includeKey}
              onChange={(e) => updateSetting("includeKey", e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-500 cursor-pointer"
            />
            <span className="text-neutral-700">Append Detailed Answer Key & Solutions</span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer select-none text-xs">
            <input
              type="checkbox"
              checked={settings.includeYear}
              onChange={(e) => updateSetting("includeYear", e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-500 cursor-pointer"
            />
            <span className="text-neutral-700">Print Year Source (e.g., GATE DA 2024)</span>
          </label>
        </div>

        {/* Content Toggles Column 2 */}
        <div className="space-y-2.5">
          <label className="block text-xs font-mono font-medium text-neutral-400 mb-1 uppercase tracking-wider">
            METADATA DISPLAY
          </label>

          <label className="flex items-center gap-3 cursor-pointer select-none text-xs">
            <input
              type="checkbox"
              checked={settings.includeMarks}
              onChange={(e) => updateSetting("includeMarks", e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-500 cursor-pointer"
            />
            <span className="text-neutral-700">Print Question Marks Indicator</span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer select-none text-xs">
            <input
              type="checkbox"
              checked={settings.includeStars}
              onChange={(e) => updateSetting("includeStars", e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-500 cursor-pointer"
            />
            <span className="text-neutral-700">Print Difficulty Star Ratings (★☆☆☆☆)</span>
          </label>
        </div>
      </div>

      {/* Chapter-Based Segregation Settings */}
      <div className="border-t border-neutral-100 mt-5 pt-5">
        <div className="flex items-center justify-between">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              id="segregate-chapters-checkbox"
              checked={settings.segregateChapters || false}
              onChange={(e) => updateSetting("segregateChapters", e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 text-neutral-950 focus:ring-neutral-500 cursor-pointer mt-0.5"
            />
            <div>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-900 block">
                Enable Chapter-Based Segregation for Print
              </span>
              <span className="text-[10px] text-neutral-400 font-normal block mt-0.5">
                Organize your typeset document into distinct syllabus chapters (volumes) with customizable question counts.
              </span>
            </div>
          </label>
        </div>

        {settings.segregateChapters && (
          <div className="bg-neutral-50 p-4 rounded border border-neutral-150 animate-fade-in mt-3">
            <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider mb-3 font-bold">
              Set Chapter Question Quota Limits (Number of Questions to Load per Volume)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.keys(settings.chapterLimits || {}).map((subject) => {
                const limit = settings.chapterLimits[subject] || 0;
                return (
                  <div key={subject} className="bg-white p-3 rounded border border-neutral-200 flex flex-col justify-between">
                    <span className="text-[11px] font-semibold text-neutral-700 leading-tight block mb-2">
                      {subject.replace("Volume ", "Vol. ")}
                    </span>
                    <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-2">
                      <span className="text-[9px] font-mono text-neutral-400 uppercase">Limit:</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const newLimits = { ...settings.chapterLimits };
                            newLimits[subject] = Math.max(0, limit - 1);
                            updateSetting("chapterLimits", newLimits);
                          }}
                          className="w-5 h-5 rounded border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-600 flex items-center justify-center font-bold text-xs cursor-pointer select-none"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min="0"
                          max="200"
                          value={limit}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(200, parseInt(e.target.value) || 0));
                            const newLimits = { ...settings.chapterLimits };
                            newLimits[subject] = val;
                            updateSetting("chapterLimits", newLimits);
                          }}
                          className="w-10 text-center py-0.5 border border-neutral-200 rounded text-xs font-mono font-bold text-neutral-950 bg-neutral-50/40"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newLimits = { ...settings.chapterLimits };
                            newLimits[subject] = Math.min(200, limit + 1);
                            updateSetting("chapterLimits", newLimits);
                          }}
                          className="w-5 h-5 rounded border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-600 flex items-center justify-center font-bold text-xs cursor-pointer select-none"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
