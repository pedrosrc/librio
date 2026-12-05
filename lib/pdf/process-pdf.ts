import { getDocument } from "pdfjs-dist";
import type { BookContent, NewBook } from "@/lib/books/types";
import { resolveBookMetadata } from "./book-metadata";
import { type ExtractionProgress, extractBookContent } from "./extract-book-content";
import { toPdfProcessingError } from "./pdf-processing-error";
import { getPdfWorker } from "./pdf-worker";
import { renderCover } from "./render-cover";

export type ProcessedPdf = {
  book: NewBook;
  content: BookContent;
};

type ProcessPdfOptions = {
  onProgress?: (progress: ExtractionProgress) => void;
};

/**
 * Reads a PDF entirely in the browser. Parsing and text extraction run in the
 * PDF.js worker; this module touches the DOM, so load it with a dynamic import
 * from client code.
 */
export async function processPdf(
  file: File,
  { onProgress }: ProcessPdfOptions = {},
): Promise<ProcessedPdf> {
  let loadingTask: ReturnType<typeof getDocument> | null = null;

  try {
    const data = new Uint8Array(await file.arrayBuffer());
    loadingTask = getDocument({ data, worker: getPdfWorker() });
    const pdfDocument = await loadingTask.promise;
    const { info } = await pdfDocument.getMetadata();
    const { title, author } = resolveBookMetadata(info, file.name);
    const coverImage = await renderCover(pdfDocument);
    const content = await extractBookContent(pdfDocument, {
      fallbackTitle: title,
      onProgress,
    });

    return {
      book: {
        title,
        author,
        pageCount: pdfDocument.numPages,
        fileName: file.name,
        fileSize: file.size,
        coverImage,
      },
      content,
    };
  } catch (error) {
    throw toPdfProcessingError(error);
  } finally {
    await loadingTask?.destroy();
  }
}
