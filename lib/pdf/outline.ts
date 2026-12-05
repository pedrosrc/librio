import type { PDFDocumentProxy } from "pdfjs-dist";
import type { ChapterStart } from "@/lib/text-reflow/types";

type OutlineDestination = Awaited<ReturnType<PDFDocumentProxy["getDestination"]>>;
type OutlineEntry = NonNullable<Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>>[number];

/**
 * The outline level that lists the chapters, resolved to page numbers. A lone
 * wrapper entry (usually the book title) is skipped in favour of its children.
 * An outline that yields fewer than two chapters does not structure the book,
 * so it is ignored and chapter headings are detected from the text instead.
 */
export async function readOutline(pdfDocument: PDFDocumentProxy): Promise<ChapterStart[]> {
  const outline = await pdfDocument.getOutline();
  if (!outline) return [];

  const chapterEntries = skipWrapperEntries(outline);
  const chapterStarts = await Promise.all(
    chapterEntries.map(async (entry): Promise<ChapterStart | null> => {
      const title = entry.title.replace(/\s+/g, " ").trim();
      const pageNumber = await resolvePageNumber(pdfDocument, entry.dest);

      return title && pageNumber ? { title, pageNumber } : null;
    }),
  );
  const resolvedStarts = chapterStarts.filter((chapterStart) => chapterStart !== null);

  return resolvedStarts.length >= 2 ? resolvedStarts : [];
}

function skipWrapperEntries(entries: OutlineEntry[]): OutlineEntry[] {
  let level = entries;
  while (level.length === 1 && level[0].items.length > 0) {
    level = level[0].items;
  }

  return level;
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
