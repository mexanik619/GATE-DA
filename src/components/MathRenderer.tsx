import React from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

interface MathRendererProps {
  text: string;
  block?: boolean;
}

export const MathRenderer: React.FC<MathRendererProps> = ({ text, block = false }) => {
  if (block) {
    try {
      const html = katex.renderToString(text, { displayMode: true, throwOnError: false });
      return <div dangerouslySetInnerHTML={{ __html: html }} className="my-3 overflow-x-auto py-1 text-center" />;
    } catch (e) {
      return <div className="font-mono text-center my-3 block bg-neutral-50 p-2 border border-neutral-200 rounded">{`$$${text}$$`}</div>;
    }
  }

  // Parse mixed text with $ inline math and render accordingly
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[\s\S]+?\$)/g);

  return (
    <span>
      {parts.map((part, index) => {
        if (part.startsWith("$$") && part.endsWith("$$")) {
          const rawMath = part.slice(2, -2);
          try {
            const html = katex.renderToString(rawMath, { displayMode: true, throwOnError: false });
            return <div key={index} dangerouslySetInnerHTML={{ __html: html }} className="my-3 overflow-x-auto py-1 text-center" />;
          } catch (e) {
            return <div key={index} className="font-mono text-center my-3 block bg-neutral-50 p-2 border border-neutral-200 rounded">{part}</div>;
          }
        } else if (part.startsWith("$") && part.endsWith("$")) {
          const rawMath = part.slice(1, -1);
          try {
            const html = katex.renderToString(rawMath, { displayMode: false, throwOnError: false });
            return <span key={index} dangerouslySetInnerHTML={{ __html: html }} className="inline-block px-0.5" />;
          } catch (e) {
            return <span key={index} className="font-mono bg-neutral-50 px-1 border border-neutral-200 rounded">{part}</span>;
          }
        }
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
};
