import { describe, expect, test } from "vitest";
import { findItemAtThreshold, readingPercentage, resolveChapterIndex } from "./reading-location";
import type { ReadingProgress } from "./types";

const progress: ReadingProgress = {
  bookId: "cartas",
  chapterIndex: 3,
  paragraphIndex: 7,
  pageNumber: 40,
  updatedAt: 0,
};

describe("resolveChapterIndex", () => {
  test("opens the chapter requested in the URL, counted from 1", () => {
    expect(resolveChapterIndex("2", progress, 10)).toBe(1);
  });

  test("keeps a requested chapter within the book", () => {
    expect(resolveChapterIndex("99", progress, 10)).toBe(9);
    expect(resolveChapterIndex("0", progress, 10)).toBe(0);
  });

  test("resumes where the reader stopped when no chapter is requested", () => {
    expect(resolveChapterIndex(null, progress, 10)).toBe(3);
    expect(resolveChapterIndex("capitulo", progress, 10)).toBe(3);
  });

  test("starts from the beginning without progress or with progress beyond the book", () => {
    expect(resolveChapterIndex(null, undefined, 10)).toBe(0);
    expect(resolveChapterIndex(null, progress, 2)).toBe(0);
  });
});

describe("readingPercentage", () => {
  test.each([
    [1, 148, 1],
    [94, 148, 64],
    [148, 148, 100],
    [200, 148, 100],
    [5, 0, 0],
  ])("page %i of %i is %i%%", (pageNumber, pageCount, percentage) => {
    expect(readingPercentage(pageNumber, pageCount)).toBe(percentage);
  });
});

describe("findItemAtThreshold", () => {
  const tops = [-300, -120, 40, 260, 900];
  const getTop = (itemIndex: number) => tops[itemIndex];

  test("finds the last item that reached the threshold", () => {
    expect(findItemAtThreshold(tops.length, getTop, 80)).toBe(2);
    expect(findItemAtThreshold(tops.length, getTop, 40)).toBe(2);
    expect(findItemAtThreshold(tops.length, getTop, 1000)).toBe(4);
  });

  test("falls back to the first item before any reached it", () => {
    expect(findItemAtThreshold(tops.length, getTop, -500)).toBe(0);
    expect(findItemAtThreshold(0, getTop, 80)).toBe(0);
  });
});
