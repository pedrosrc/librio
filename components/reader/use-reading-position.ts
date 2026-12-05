"use client";

import { useEffect, useRef, useState } from "react";
import type { ChapterBlock } from "@/lib/reading/chapter-blocks";
import { findItemAtThreshold } from "@/lib/reading/reading-location";
import { saveReadingProgress } from "@/lib/reading/reading-progress-repository";
import type { ReadingPosition } from "@/lib/reading/types";

/** Distance from the top of the viewport, below the sticky top bar, where the reader is considered to be. */
const READING_LINE_OFFSET = 96;
const BOTTOM_TOLERANCE = 2;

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
  const [currentBlockIndex, setCurrentBlockIndex] = useState(() =>
    findResumeBlockIndex(blocks, resumeParagraphIndex),
  );
  const resumeBlockIndex = useRef(currentBlockIndex);

  useEffect(() => {
    const resumeElement = findBlockElements(chapterTextRef.current)[resumeBlockIndex.current];

    if (resumeBlockIndex.current > 0 && resumeElement) {
      resumeElement.scrollIntoView({ block: "start" });
    } else {
      window.scrollTo({ top: 0 });
    }
  }, []);

  useEffect(() => {
    const chapterText = chapterTextRef.current;
    const blockElements = findBlockElements(chapterText);
    let animationFrame = 0;

    const updateCurrentBlock = () => {
      animationFrame = 0;
      // Scrolling can still reach this reader right after Next.js hides it to show another
      // route; hidden blocks all measure 0, which would look like the end of the chapter.
      if (!chapterText || chapterText.getClientRects().length === 0) return;

      const isAtBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - BOTTOM_TOLERANCE;

      setCurrentBlockIndex(
        isAtBottom
          ? blockElements.length - 1
          : findItemAtThreshold(
              blockElements.length,
              (blockIndex) => blockElements[blockIndex].getBoundingClientRect().top,
              READING_LINE_OFFSET,
            ),
      );
    };
    const handleScroll = () => {
      animationFrame ||= requestAnimationFrame(updateCurrentBlock);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(animationFrame);
    };
  }, [blocks]);

  const currentBlock = blocks[currentBlockIndex];

  useEffect(() => {
    if (!currentBlock) return;

    const position: ReadingPosition = {
      chapterIndex,
      paragraphIndex: currentBlock.paragraphIndex,
      pageNumber: currentBlock.pageNumber,
    };
    onPositionChange(position);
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

function findBlockElements(chapterText: HTMLElement | null) {
  return [...(chapterText?.querySelectorAll<HTMLElement>("[data-paragraph-index]") ?? [])];
}
