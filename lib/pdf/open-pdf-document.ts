import { getDocument, type PDFDocumentProxy } from "pdfjs-dist";
import { getPdfWorker } from "./pdf-worker";
import { toPdfProcessingError } from "./pdf-processing-error";

export type OpenedPdfDocument = {
  pdfDocument: PDFDocumentProxy;
  close: () => Promise<void>;
};

/**
 * Opens a stored PDF for viewing. Browser-only: load this module with a dynamic import
 * from client code, so PDF.js stays out of the initial bundle.
 */
export async function openPdfDocument(file: Blob): Promise<OpenedPdfDocument> {
  const loadingTask = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    worker: getPdfWorker(),
  });

  try {
    const pdfDocument = await loadingTask.promise;

    return { pdfDocument, close: () => loadingTask.destroy() };
  } catch (error) {
    await loadingTask.destroy();
    throw toPdfProcessingError(error);
  }
}
