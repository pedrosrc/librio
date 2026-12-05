import { PDFWorker } from "pdfjs-dist";

let pdfWorker: PDFWorker | null = null;

/**
 * One long-lived PDF.js worker shared by imports and the PDF viewer. Passing it
 * explicitly to getDocument means destroying a finished document never tears down
 * the worker that other documents are still using. Browser-only.
 */
export function getPdfWorker(): PDFWorker {
  if (!pdfWorker || pdfWorker.destroyed) {
    pdfWorker = PDFWorker.create({
      port: new Worker(
        new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url),
        { type: "module" },
      ),
    });
  }

  return pdfWorker;
}
