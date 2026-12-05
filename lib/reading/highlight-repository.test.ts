// @vitest-environment node
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Highlight } from "./types";

type HighlightRepository = typeof import("./highlight-repository");
type BookRepository = typeof import("@/lib/books/book-repository");

let highlightRepository: HighlightRepository;
let bookRepository: BookRepository;

function highlight(bookId: string, id: string, chapterIndex: number, paragraphIndex: number): Highlight {
  return {
    bookId,
    id,
    chapterIndex,
    start: { paragraphIndex, offset: 0 },
    end: { paragraphIndex, offset: 10 },
    text: "Trecho",
    pageNumber: 1,
    createdAt: 0,
  };
}

beforeEach(async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.resetModules();
  highlightRepository = await import("./highlight-repository");
  bookRepository = await import("@/lib/books/book-repository");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("highlight repository", () => {
  test("lists the highlights of a book in reading order", async () => {
    await highlightRepository.saveHighlight(highlight("cartas", "c", 1, 0));
    await highlightRepository.saveHighlight(highlight("cartas", "a", 0, 5));
    await highlightRepository.saveHighlight(highlight("cartas", "b", 0, 9));
    await highlightRepository.saveHighlight(highlight("outro-livro", "d", 0, 0));

    expect((await highlightRepository.listHighlights("cartas")).map(({ id }) => id)).toEqual(["a", "b", "c"]);
  });

  test("replaces the highlights a new one was joined from", async () => {
    const first = highlight("cartas", "first", 0, 1);
    const second = highlight("cartas", "second", 0, 2);
    await highlightRepository.saveHighlight(first);
    await highlightRepository.saveHighlight(second);

    await highlightRepository.saveHighlight(highlight("cartas", "joined", 0, 1), [first, second]);

    expect((await highlightRepository.listHighlights("cartas")).map(({ id }) => id)).toEqual(["joined"]);
  });

  test("removes a highlight", async () => {
    await highlightRepository.saveHighlight(highlight("cartas", "kept", 0, 1));
    await highlightRepository.saveHighlight(highlight("cartas", "removed", 0, 2));

    await highlightRepository.removeHighlight("cartas", "removed");

    expect((await highlightRepository.listHighlights("cartas")).map(({ id }) => id)).toEqual(["kept"]);
  });

  test("forgets the highlights of a deleted book and keeps those of other books", async () => {
    const book = await bookRepository.addBook(
      { title: "Cartas", author: null, pageCount: 3, fileName: "cartas.pdf", fileSize: 4, coverImage: null },
      new Blob(["%PDF"]),
      { chapters: [] },
    );
    await highlightRepository.saveHighlight(highlight(book.id, "a", 0, 1));
    await highlightRepository.saveHighlight(highlight("outro-livro", "b", 0, 1));

    await bookRepository.deleteBook(book.id);

    expect(await highlightRepository.listHighlights(book.id)).toEqual([]);
    expect(await highlightRepository.listHighlights("outro-livro")).toHaveLength(1);
  });
});
