// @vitest-environment node
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

type BookmarkRepository = typeof import("./bookmark-repository");
type BookRepository = typeof import("@/lib/books/book-repository");

let bookmarkRepository: BookmarkRepository;
let bookRepository: BookRepository;

beforeEach(async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.resetModules();
  bookmarkRepository = await import("./bookmark-repository");
  bookRepository = await import("@/lib/books/book-repository");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("bookmark repository", () => {
  test("lists the bookmarks of a book in page order", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: 1_000 });
    await bookmarkRepository.addBookmark("cartas", 94);
    await bookmarkRepository.addBookmark("cartas", 12);
    await bookmarkRepository.addBookmark("outro-livro", 5);

    expect(await bookmarkRepository.listBookmarks("cartas")).toEqual([
      { bookId: "cartas", pageNumber: 12, createdAt: 1_000 },
      { bookId: "cartas", pageNumber: 94, createdAt: 1_000 },
    ]);
  });

  test("keeps a single bookmark per page", async () => {
    await bookmarkRepository.addBookmark("cartas", 12);
    await bookmarkRepository.addBookmark("cartas", 12);

    expect(await bookmarkRepository.listBookmarks("cartas")).toHaveLength(1);
  });

  test("removes a bookmark", async () => {
    await bookmarkRepository.addBookmark("cartas", 12);
    await bookmarkRepository.addBookmark("cartas", 94);

    await bookmarkRepository.removeBookmark("cartas", 12);

    expect((await bookmarkRepository.listBookmarks("cartas")).map((bookmark) => bookmark.pageNumber)).toEqual([94]);
  });

  test("forgets the bookmarks of a deleted book and keeps those of other books", async () => {
    const book = await bookRepository.addBook(
      { title: "Cartas", author: null, pageCount: 3, fileName: "cartas.pdf", fileSize: 4, coverImage: null },
      new Blob(["%PDF"]),
      { chapters: [] },
    );
    await bookmarkRepository.addBookmark(book.id, 1);
    await bookmarkRepository.addBookmark(book.id, 3);
    await bookmarkRepository.addBookmark("outro-livro", 2);

    await bookRepository.deleteBook(book.id);

    expect(await bookmarkRepository.listBookmarks(book.id)).toEqual([]);
    expect(await bookmarkRepository.listBookmarks("outro-livro")).toHaveLength(1);
  });
});
