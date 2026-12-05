"use client";

import { useEffect, useRef } from "react";
import type { ChapterBlock } from "@/lib/reading/chapter-blocks";
import { saveReadingProgress } from "@/lib/reading/reading-progress-repository";
import type { ReadingPosition } from "@/lib/reading/types";
import { useItemAtReadingLine } from "./use-item-at-reading-line";

type UseReadingPositionOptions = {
  bookId: string;
  chapterIndex: number;
  blocks: ChapterBlock[];
  /** Paragraph to scroll back to when the chapter opens; `null` opens it at the top. */
  resumeParagraphIndex: number | null;
  onPositionChange: (position: ReadingPosition) => void;
};

/**
 * Follows which block of the chapter is being read while scrolling and saves it as
 * the reading progress of the book.
 */
export function useReadingPosition({
  bookId,
  chapterIndex,
  blocks,
  resumeParagraphIndex,
  onPositionChange,
}: UseReadingPositionOptions) {
  const chapterTextRef = useRef<HTMLElement>(null);
  const resumeBlockIndex = findResumeBlockIndex(blocks, resumeParagraphIndex);
  const { itemIndex: currentBlockIndex } = useItemAtReadingLine({
    containerRef: chapterTextRef,
    itemSelector: "[data-paragraph-index]",
    itemCount: blocks.length,
    initialItemIndex: resumeBlockIndex,
  });
  const currentBlock = blocks[currentBlockIndex];
  // The saved position may come from a page of the original PDF, which is more precise than
  // the paragraph it maps to; resuming at it must not overwrite it until the reader moves on.
  const resumedBlock = useRef(resumeParagraphIndex === null ? null : blocks[resumeBlockIndex]);

  useEffect(() => {
    if (!currentBlock) return;

    const position: ReadingPosition = {
      chapterIndex,
      paragraphIndex: currentBlock.paragraphIndex,
      pageNumber: currentBlock.pageNumber,
    };
    onPositionChange(position);
    if (currentBlock === resumedBlock.current) return;

    resumedBlock.current = null;
    saveReadingProgress(bookId, position).catch(() => {
      // Losing a progress update must not interrupt reading; the next position change retries.
    });
  }, [bookId, chapterIndex, currentBlock, onPositionChange]);

  return { chapterTextRef, currentBlock };
}

function findResumeBlockIndex(blocks: ChapterBlock[], resumeParagraphIndex: number | null) {
  if (resumeParagraphIndex === null) return 0;

  const blockIndex = blocks.findIndex((block) => block.paragraphIndex >= resumeParagraphIndex);

  return blockIndex === -1 ? 0 : blockIndex;
}
