import type { PDFDocumentProxy } from "pdfjs-dist";
import type { BookContent } from "@/lib/books/types";
import { buildChapters } from "@/lib/text-reflow/build-chapters";
import { reflowPages } from "@/lib/text-reflow/reflow-pages";
import type { TextFragment } from "@/lib/text-reflow/types";
import { readOutline } from "./outline";
import { toTextFragments } from "./text-fragments";

/** Below this average, the PDF is treated as scanned images without selectable text. */
const MIN_CHARACTERS_PER_PAGE = 20;

export type ExtractionProgress = {
  processedPages: number;
  totalPages: number;
};

type ExtractBookContentOptions = {
  fallbackTitle: string;
  onProgress?: (progress: ExtractionProgress) => void;
};

export async function extractBookContent(
  pdfDocument: PDFDocumentProxy,
  { fallbackTitle, onProgress }: ExtractBookContentOptions,
): Promise<BookContent> {
  const totalPages = pdfDocument.numPages;
  const pages: TextFragment[][] = [];

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
    const page = await pdfDocument.getPage(pageNumber);
    const textContent = await page.getTextContent();
    pages.push(toTextFragments(textContent.items));
    page.cleanup();

    onProgress?.({ processedPages: pageNumber, totalPages });
  }

  if (!hasTextLayer(pages)) return { chapters: [] };

  const outline = await readOutline(pdfDocument);

  return {
    chapters: buildChapters(reflowPages(pages), { outline, fallbackTitle }),
  };
}

function hasTextLayer(pages: TextFragment[][]) {
  const characterCount = pages
    .flat()
    .reduce((count, fragment) => count + fragment.text.trim().length, 0);

  return pages.length > 0 && characterCount / pages.length >= MIN_CHARACTERS_PER_PAGE;
}
