// @vitest-environment node
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { BookContent, NewBook } from "./types";

type BookRepository = typeof import("./book-repository");

let bookRepository: BookRepository;

function createNewBook(overrides: Partial<NewBook> = {}): NewBook {
  return {
    title: "Cartas a um Jovem Poeta",
    author: "Rainer Maria Rilke",
    pageCount: 148,
    fileName: "cartas.pdf",
    fileSize: 1024,
    coverImage: null,
    ...overrides,
  };
}

const bookContent: BookContent = {
  chapters: [
    {
      title: "Carta I",
      startPageNumber: 3,
      paragraphs: [{ text: "Você me pergunta se os seus versos são bons.", pageNumber: 3, fontSize: 12 }],
    },
  ],
};

beforeEach(async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.resetModules();
  bookRepository = await import("./book-repository");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("book repository", () => {
  test("adds a book with a generated id and import date", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-05T10:00:00Z") });

    const book = await bookRepository.addBook(createNewBook(), new Blob(["%PDF"]), bookContent);

    expect(book.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(book.importedAt).toBe(Date.parse("2026-12-05T10:00:00Z"));
    expect(await bookRepository.getBook(book.id)).toEqual(book);
  });

  test("stores the original PDF file separately from the book", async () => {
    const book = await bookRepository.addBook(
      createNewBook(),
      new Blob(["%PDF-1.7"], { type: "application/pdf" }),
      bookContent,
    );

    const storedFile = await bookRepository.getBookFile(book.id);

    expect(storedFile?.type).toBe("application/pdf");
    expect(await storedFile?.text()).toBe("%PDF-1.7");
  });

  test("lists books from the most recently imported", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: 1_000 });
    await bookRepository.addBook(createNewBook({ title: "Primeiro" }), new Blob(), bookContent);
    vi.setSystemTime(2_000);
    await bookRepository.addBook(createNewBook({ title: "Segundo" }), new Blob(), bookContent);

    const books = await bookRepository.listBooks();

    expect(books.map((book) => book.title)).toEqual(["Segundo", "Primeiro"]);
  });

  test("returns an empty list when the library is empty", async () => {
    expect(await bookRepository.listBooks()).toEqual([]);
  });

  test("stores the reflowed content of the book", async () => {
    const book = await bookRepository.addBook(createNewBook(), new Blob(), bookContent);

    expect(await bookRepository.getBookContent(book.id)).toEqual(bookContent);
  });

  test("returns undefined for unknown books", async () => {
    expect(await bookRepository.getBook("missing")).toBeUndefined();
    expect(await bookRepository.getBookFile("missing")).toBeUndefined();
    expect(await bookRepository.getBookContent("missing")).toBeUndefined();
  });

  test("deletes the book together with its file and content", async () => {
    const book = await bookRepository.addBook(createNewBook(), new Blob(["%PDF"]), bookContent);

    await bookRepository.deleteBook(book.id);

    expect(await bookRepository.getBook(book.id)).toBeUndefined();
    expect(await bookRepository.getBookFile(book.id)).toBeUndefined();
    expect(await bookRepository.getBookContent(book.id)).toBeUndefined();
    expect(await bookRepository.listBooks()).toEqual([]);
  });
});
