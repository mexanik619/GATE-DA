import React from "react";

/** Figures cropped from an imported PDF. Renders nothing for questions without images. */
export const QuestionImages: React.FC<{ images?: string[] }> = ({ images }) => {
  if (!images || images.length === 0) return null;
  return (
    <div className="print-diagram print-avoid-break my-3 space-y-2">
      {images.map((src, i) => (
        <img
          key={i}
          src={src}
          alt={`Figure ${i + 1} for this question`}
          className="max-w-full h-auto border border-neutral-100 rounded bg-white"
          loading="lazy"
        />
      ))}
    </div>
  );
};
