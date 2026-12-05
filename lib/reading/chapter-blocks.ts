import { isHeading } from "@/lib/text-reflow/headings";
import { predominantFontSize } from "@/lib/text-reflow/predominant-font-size";
import type { Chapter } from "@/lib/text-reflow/types";

export type ChapterBlock = {
  kind: "heading" | "paragraph";
  text: string;
  pageNumber: number;
  /** Index in `chapter.paragraphs`, kept stable so reading positions survive rendering changes. */
  paragraphIndex: number;
};

/**
 * Turns a chapter into the blocks shown by the reader: larger paragraphs become
 * subheadings, and headings at the start that only repeat the chapter title are dropped.
 */
export function toChapterBlocks(chapter: Chapter): ChapterBlock[] {
  const bodyFontSize = predominantFontSize(chapter.paragraphs);
  const normalizedTitle = normalizeText(chapter.title);
  const blocks: ChapterBlock[] = [];
  let isAtChapterStart = true;

  chapter.paragraphs.forEach((paragraph, paragraphIndex) => {
    const kind = isHeading(paragraph, bodyFontSize) ? "heading" : "paragraph";
    const repeatsTitle =
      kind === "heading" && normalizedTitle.includes(normalizeText(paragraph.text));

    if (isAtChapterStart && repeatsTitle) return;

    isAtChapterStart = false;
    blocks.push({ kind, text: paragraph.text, pageNumber: paragraph.pageNumber, paragraphIndex });
  });

  return blocks;
}

function normalizeText(text: string) {
  return text.toLocaleLowerCase("pt-BR").replace(/\s+/g, " ").trim();
}
