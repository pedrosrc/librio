import type { Chapter } from "@/lib/text-reflow/types";
import type { ReadingPosition, ReadingProgress } from "./types";

/**
 * The chapter to open: the one in the URL (`?chapter=`, counted from 1), else the
 * one where the reader stopped, else the first.
 */
export function resolveChapterIndex(
  requestedChapter: string | null,
  progress: ReadingProgress | undefined,
  chapterCount: number,
): number {
  const requestedChapterIndex = parseChapterIndex(requestedChapter, chapterCount);
  if (requestedChapterIndex !== null) return requestedChapterIndex;

  if (progress && progress.chapterIndex < chapterCount) return progress.chapterIndex;

  return 0;
}

/** The chapter asked for in the URL (`?chapter=`, counted from 1), kept within the book; `null` when there is none. */
export function parseChapterIndex(requestedChapter: string | null, chapterCount: number): number | null {
  const requestedChapterNumber = Number(requestedChapter);
  if (!requestedChapter || !Number.isInteger(requestedChapterNumber)) return null;

  return clamp(requestedChapterNumber, 1, chapterCount) - 1;
}

/**
 * The PDF page to open: the one in the URL (`?page=`), else the page where the reader
 * stopped in either reading mode, else the first.
 */
export function resolvePageNumber(
  requestedPage: string | null,
  progress: ReadingProgress | undefined,
  pageCount: number,
): number {
  return parsePageNumber(requestedPage, pageCount) ?? clamp(progress?.pageNumber ?? 1, 1, pageCount);
}

/** The page asked for in the URL (`?page=`), kept within the book; `null` when there is none. */
export function parsePageNumber(requestedPage: string | null, pageCount: number): number | null {
  const requestedPageNumber = Number(requestedPage);
  if (!requestedPage || !Number.isInteger(requestedPageNumber)) return null;

  return clamp(requestedPageNumber, 1, pageCount);
}

/**
 * The reading position of a PDF page: the paragraph that holds the top of the page, so
 * switching to the reflowed text never skips any of it. Paragraphs only record the page
 * they start on, so this is the opening of a chapter that starts on the page, else the
 * last paragraph started on an earlier page, else the first paragraph of the book.
 */
export function positionForPage(chapters: Chapter[], pageNumber: number): ReadingPosition {
  const chapterStartingOnPage = chapters.findIndex(
    (chapter) => chapter.startPageNumber === pageNumber && chapter.paragraphs.length > 0,
  );
  if (chapterStartingOnPage !== -1) {
    return { chapterIndex: chapterStartingOnPage, paragraphIndex: 0, pageNumber };
  }

  let position: ReadingPosition = { chapterIndex: 0, paragraphIndex: 0, pageNumber };

  for (const [chapterIndex, chapter] of chapters.entries()) {
    for (const [paragraphIndex, paragraph] of chapter.paragraphs.entries()) {
      if (paragraph.pageNumber >= pageNumber) return position;

      position = { chapterIndex, paragraphIndex, pageNumber };
    }
  }

  return position;
}

/**
 * Where the reflowed text opens a PDF page asked for directly, such as a bookmark: the first
 * paragraph that starts on the page, which is where the reflowed reader marks a page, else
 * the paragraph that continues onto it.
 *
 * A page can hold the end of a chapter and the start of the next, so a link that knows its
 * chapter, such as a highlight, gives it: the page is then looked for only in that chapter,
 * which otherwise opens at its start.
 */
export function positionForPageStart(
  chapters: Chapter[],
  pageNumber: number,
  chapterIndex: number | null = null,
): ReadingPosition {
  if (chapterIndex !== null) {
    const paragraphIndex = chapters[chapterIndex].paragraphs.findIndex(
      (paragraph) => paragraph.pageNumber === pageNumber,
    );

    return { chapterIndex, paragraphIndex: Math.max(paragraphIndex, 0), pageNumber };
  }

  for (const [chapterIndex, chapter] of chapters.entries()) {
    const paragraphIndex = chapter.paragraphs.findIndex(
      (paragraph) => paragraph.pageNumber === pageNumber,
    );

    if (paragraphIndex !== -1) return { chapterIndex, paragraphIndex, pageNumber };
  }

  return positionForPage(chapters, pageNumber);
}

/** The chapter a PDF page belongs to: the last one starting on it or before it; `null` before the first. */
export function chapterIndexAtPage(chapters: Chapter[], pageNumber: number): number | null {
  const chapterIndex = chapters.findLastIndex((chapter) => chapter.startPageNumber <= pageNumber);

  return chapterIndex === -1 ? null : chapterIndex;
}

export function readingPercentage(pageNumber: number, pageCount: number) {
  if (pageCount <= 0) return 0;

  return Math.min(100, Math.max(0, Math.round((pageNumber / pageCount) * 100)));
}

/**
 * The last item whose top edge is at or above `threshold`, found by binary search
 * because items are laid out top to bottom. Returns 0 when none has reached it yet.
 */
export function findItemAtThreshold(
  itemCount: number,
  getItemTop: (itemIndex: number) => number,
  threshold: number,
): number {
  let low = 0;
  let high = itemCount - 1;
  let found = 0;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);

    if (getItemTop(middle) <= threshold) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return found;
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}
