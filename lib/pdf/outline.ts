import type { PDFDocumentProxy } from "pdfjs-dist";
import type { ChapterStart } from "@/lib/text-reflow/types";

type OutlineDestination = Awaited<ReturnType<PDFDocumentProxy["getDestination"]>>;

/** Top-level outline entries resolved to page numbers. Broken entries are skipped. */
export async function readOutline(pdfDocument: PDFDocumentProxy): Promise<ChapterStart[]> {
  const outline = await pdfDocument.getOutline();
  if (!outline) return [];

  const chapterStarts = await Promise.all(
    outline.map(async (entry): Promise<ChapterStart | null> => {
      const title = entry.title.replace(/\s+/g, " ").trim();
      const pageNumber = await resolvePageNumber(pdfDocument, entry.dest);

      return title && pageNumber ? { title, pageNumber } : null;
    }),
  );

  return chapterStarts.filter((chapterStart) => chapterStart !== null);
}

async function resolvePageNumber(
  pdfDocument: PDFDocumentProxy,
  destination: string | OutlineDestination,
): Promise<number | null> {
  try {
    const explicitDestination =
      typeof destination === "string"
        ? await pdfDocument.getDestination(destination)
        : destination;
    const pageReference = explicitDestination?.[0];
    if (pageReference === undefined || pageReference === null) return null;

    const pageIndex =
      typeof pageReference === "number"
        ? pageReference
        : await pdfDocument.getPageIndex(pageReference);

    return pageIndex + 1;
  } catch {
    return null;
  }
}
