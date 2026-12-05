import { buildPageLines } from "./build-lines";
import {
  buildPageParagraphs,
  mergeParagraphsAcrossPages,
} from "./build-paragraphs";
import { resolveAmbiguousJoins } from "./ambiguous-joins";
import type { Paragraph, TextFragment } from "./types";

/** Turns the positioned text of every page, in page order, into the book's paragraphs. */
export function reflowPages(pages: TextFragment[][]): Paragraph[] {
  const pageParagraphs = pages.map((fragments, pageIndex) =>
    buildPageParagraphs(buildPageLines(fragments), pageIndex + 1),
  );

  return resolveAmbiguousJoins(mergeParagraphsAcrossPages(pageParagraphs));
}
