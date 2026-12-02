/// <reference types="vite/client" />
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { pagesFromDoc, dropRepeatedFigures, type Figure, type PdfPageData } from "./pdfParse";
import { detectFigures } from "./pdfFigures";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export interface ExtractedPdf {
  pages: PdfPageData[];
  figures: Figure[];
}

/** Read a PDF in the browser: text lines per page, plus cropped images of any figures. */
export async function extractPdf(file: File): Promise<ExtractedPdf> {
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages = await pagesFromDoc(doc);

  let figures: Figure[] = [];
  try {
    figures = dropRepeatedFigures(await detectFigures(doc, pages), pages);
  } catch (e) {
    // Figure capture is best-effort: never lose the text because a page failed to render.
    console.warn("Figure detection failed:", e);
  }
  return { pages, figures };
}
