import type { PDFDocumentProxy } from "pdfjs-dist";

const COVER_WIDTH = 480;
const COVER_QUALITY = 0.85;

/** Renders the first page as a JPEG cover. Browser-only; returns null if rendering fails. */
export async function renderCover(pdfDocument: PDFDocumentProxy): Promise<Blob | null> {
  try {
    const page = await pdfDocument.getPage(1);
    const scale = COVER_WIDTH / page.getViewport({ scale: 1 }).width;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    page.cleanup();

    return await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", COVER_QUALITY),
    );
  } catch {
    return null;
  }
}
