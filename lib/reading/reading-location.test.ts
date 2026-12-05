import { describe, expect, test } from "vitest";
import type { Chapter } from "@/lib/text-reflow/types";
import {
  chapterIndexAtPage,
  findItemAtThreshold,
  parsePageNumber,
  positionForPage,
  positionForPageStart,
  readingPercentage,
  resolveChapterIndex,
  resolvePageNumber,
} from "./reading-location";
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

describe("resolvePageNumber", () => {
  test("opens the page requested in the URL, within the book", () => {
    expect(resolvePageNumber("12", progress, 148)).toBe(12);
    expect(resolvePageNumber("999", progress, 148)).toBe(148);
    expect(resolvePageNumber("0", progress, 148)).toBe(1);
  });

  test("resumes at the page where the reader stopped, else at the first page", () => {
    expect(resolvePageNumber(null, progress, 148)).toBe(40);
    expect(resolvePageNumber("página", progress, 148)).toBe(40);
    expect(resolvePageNumber(null, undefined, 148)).toBe(1);
    expect(resolvePageNumber(null, progress, 30)).toBe(30);
  });
});

describe("positionForPage", () => {
  const paragraph = (pageNumber: number) => ({ text: "Texto", pageNumber, fontSize: 11 });
  const chapters: Chapter[] = [
    { title: "Carta I", startPageNumber: 3, paragraphs: [paragraph(3), paragraph(4), paragraph(6)] },
    { title: "Carta II", startPageNumber: 8, paragraphs: [paragraph(8), paragraph(9)] },
  ];

  test("points to the paragraph that continues onto the page", () => {
    expect(positionForPage(chapters, 4)).toEqual({ chapterIndex: 0, paragraphIndex: 0, pageNumber: 4 });
    expect(positionForPage(chapters, 6)).toEqual({ chapterIndex: 0, paragraphIndex: 1, pageNumber: 6 });
    expect(positionForPage(chapters, 9)).toEqual({ chapterIndex: 1, paragraphIndex: 0, pageNumber: 9 });
  });

  test("stays on the earlier paragraph when the page has no text of its own", () => {
    expect(positionForPage(chapters, 5)).toEqual({ chapterIndex: 0, paragraphIndex: 1, pageNumber: 5 });
    expect(positionForPage(chapters, 7)).toEqual({ chapterIndex: 0, paragraphIndex: 2, pageNumber: 7 });
  });

  test("points to the opening of a chapter that starts on the page", () => {
    expect(positionForPage(chapters, 8)).toEqual({ chapterIndex: 1, paragraphIndex: 0, pageNumber: 8 });
  });

  test("points to the first paragraph for pages before the text", () => {
    expect(positionForPage(chapters, 1)).toEqual({ chapterIndex: 0, paragraphIndex: 0, pageNumber: 1 });
    expect(positionForPage(chapters, 3)).toEqual({ chapterIndex: 0, paragraphIndex: 0, pageNumber: 3 });
  });

  test("points to the last paragraph for pages after the text", () => {
    expect(positionForPage(chapters, 20)).toEqual({ chapterIndex: 1, paragraphIndex: 1, pageNumber: 20 });
  });

  test("keeps only the page for a book without text", () => {
    expect(positionForPage([], 12)).toEqual({ chapterIndex: 0, paragraphIndex: 0, pageNumber: 12 });
  });
});

describe("chapterIndexAtPage", () => {
  const chapter = (startPageNumber: number) => ({ title: "Carta", startPageNumber, paragraphs: [] });
  const chapters = [chapter(3), chapter(8), chapter(8), chapter(15)];

  test("finds the chapter the page belongs to", () => {
    expect(chapterIndexAtPage(chapters, 3)).toBe(0);
    expect(chapterIndexAtPage(chapters, 7)).toBe(0);
    expect(chapterIndexAtPage(chapters, 20)).toBe(3);
  });

  test("picks the last of the chapters starting on the same page", () => {
    expect(chapterIndexAtPage(chapters, 8)).toBe(2);
  });

  test("has no chapter before the first one or in a book without chapters", () => {
    expect(chapterIndexAtPage(chapters, 1)).toBeNull();
    expect(chapterIndexAtPage([], 4)).toBeNull();
  });
});

describe("parsePageNumber", () => {
  test("reads the page asked for, kept within the book", () => {
    expect(parsePageNumber("12", 30)).toBe(12);
    expect(parsePageNumber("99", 30)).toBe(30);
    expect(parsePageNumber("0", 30)).toBe(1);
  });

  test("ignores a missing or invalid page", () => {
    expect(parsePageNumber(null, 30)).toBeNull();
    expect(parsePageNumber("", 30)).toBeNull();
    expect(parsePageNumber("doze", 30)).toBeNull();
    expect(parsePageNumber("2.5", 30)).toBeNull();
  });
});

describe("positionForPageStart", () => {
  const paragraph = (pageNumber: number) => ({ text: "Texto", pageNumber, fontSize: 11 });
  const chapters: Chapter[] = [
    { title: "Carta I", startPageNumber: 3, paragraphs: [paragraph(3), paragraph(4), paragraph(4), paragraph(6)] },
    { title: "Carta II", startPageNumber: 8, paragraphs: [paragraph(8), paragraph(9)] },
  ];

  test("points to the first paragraph that starts on the page", () => {
    expect(positionForPageStart(chapters, 4)).toEqual({ chapterIndex: 0, paragraphIndex: 1, pageNumber: 4 });
    expect(positionForPageStart(chapters, 9)).toEqual({ chapterIndex: 1, paragraphIndex: 1, pageNumber: 9 });
  });

  test("falls back to the paragraph that continues onto a page with none of its own", () => {
    expect(positionForPageStart(chapters, 5)).toEqual({ chapterIndex: 0, paragraphIndex: 2, pageNumber: 5 });
  });

  test("looks for the page only in the chapter given, as a page can end one chapter and start the next", () => {
    const sharingPage: Chapter[] = [
      { title: "Carta I", startPageNumber: 3, paragraphs: [paragraph(3), paragraph(8)] },
      { title: "Carta II", startPageNumber: 8, paragraphs: [paragraph(8), paragraph(9)] },
    ];

    expect(positionForPageStart(sharingPage, 8)).toEqual({ chapterIndex: 0, paragraphIndex: 1, pageNumber: 8 });
    expect(positionForPageStart(sharingPage, 8, 1)).toEqual({ chapterIndex: 1, paragraphIndex: 0, pageNumber: 8 });
    expect(positionForPageStart(sharingPage, 9, 1)).toEqual({ chapterIndex: 1, paragraphIndex: 1, pageNumber: 9 });
  });

  test("opens the chapter given at its start when the page is not in it", () => {
    expect(positionForPageStart(chapters, 9, 0)).toEqual({ chapterIndex: 0, paragraphIndex: 0, pageNumber: 9 });
  });
});
