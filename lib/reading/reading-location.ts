import type { ReadingProgress } from "./types";

/**
 * The chapter to open: the one in the URL (`?chapter=`, counted from 1), else the
 * one where the reader stopped, else the first.
 */
export function resolveChapterIndex(
  requestedChapter: string | null,
  progress: ReadingProgress | undefined,
  chapterCount: number,
): number {
  const requestedChapterNumber = Number(requestedChapter);
  if (requestedChapter && Number.isInteger(requestedChapterNumber)) {
    return Math.min(Math.max(requestedChapterNumber, 1), chapterCount) - 1;
  }

  if (progress && progress.chapterIndex < chapterCount) return progress.chapterIndex;

  return 0;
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
