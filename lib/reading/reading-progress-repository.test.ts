// @vitest-environment node
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

type ReadingProgressRepository = typeof import("./reading-progress-repository");
type BookRepository = typeof import("@/lib/books/book-repository");

let readingProgressRepository: ReadingProgressRepository;
let bookRepository: BookRepository;

beforeEach(async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.resetModules();
  readingProgressRepository = await import("./reading-progress-repository");
  bookRepository = await import("@/lib/books/book-repository");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("reading progress repository", () => {
  test("keeps only the latest position of each book", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: 1_000 });
    await readingProgressRepository.saveReadingProgress("cartas", {
      chapterIndex: 1,
      paragraphIndex: 4,
      pageNumber: 12,
    });
    vi.setSystemTime(2_000);
    await readingProgressRepository.saveReadingProgress("cartas", {
      chapterIndex: 2,
      paragraphIndex: 0,
      pageNumber: 20,
    });

    expect(await readingProgressRepository.getReadingProgress("cartas")).toEqual({
      bookId: "cartas",
      chapterIndex: 2,
      paragraphIndex: 0,
      pageNumber: 20,
      updatedAt: 2_000,
    });
  });

  test("returns undefined for a book that was never opened", async () => {
    expect(await readingProgressRepository.getReadingProgress("nunca-aberto")).toBeUndefined();
  });

  test("forgets the progress when the book is deleted", async () => {
    const book = await bookRepository.addBook(
      { title: "Cartas", author: null, pageCount: 3, fileName: "cartas.pdf", fileSize: 4, coverImage: null },
      new Blob(["%PDF"]),
      { chapters: [] },
    );
    await readingProgressRepository.saveReadingProgress(book.id, {
      chapterIndex: 0,
      paragraphIndex: 2,
      pageNumber: 1,
    });

    await bookRepository.deleteBook(book.id);

    expect(await readingProgressRepository.getReadingProgress(book.id)).toBeUndefined();
  });
});
