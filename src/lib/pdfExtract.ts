/// <reference types="vite/client" />
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { pagesFromDoc } from "./pdfParse";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Read a PDF in the browser and return its text as lines, one array per page. */
export async function extractPdfPages(file: File): Promise<string[][]> {
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  return pagesFromDoc(doc);
}
