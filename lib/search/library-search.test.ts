import { beforeEach, describe, expect, test, vi } from "vitest";
import { getBookContent, listBooks } from "@/lib/books/book-repository";
import type { Book, BookContent } from "@/lib/books/types";
import { PASSAGES_SHOWN_PER_BOOK, searchBook, searchLibrary } from "./library-search";

vi.mock("@/lib/books/book-repository", () => ({ listBooks: vi.fn(), getBookContent: vi.fn() }));

function book(id: string, title: string, author: string | null = null): Book {
  return { id, title, author, pageCount: 10, fileName: `${id}.pdf`, fileSize: 1, coverImage: null, importedAt: 0 };
}

const paragraph = (text: string, pageNumber: number) => ({ text, pageNumber, fontSize: 11 });

const cartas: BookContent = {
  chapters: [
    { title: "Carta I", startPageNumber: 3, paragraphs: [paragraph("Ninguém pode ajudá-lo.", 3)] },
    {
      title: "Carta II",
      startPageNumber: 7,
      paragraphs: [paragraph("Ame a sua solidão.", 7), paragraph("Nada aqui.", 8), paragraph("A SOLIDAO é grande.", 9)],
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("searchBook", () => {
  test("lists the paragraphs where the query occurs, in reading order", () => {
    const result = searchBook(book("cartas", "Cartas a um Jovem Poeta"), cartas, "solidao");

    expect(result.matchesBook).toBe(false);
    expect(result.passageCount).toBe(2);
    expect(result.passages.map(({ chapterIndex, paragraphIndex, pageNumber }) => [chapterIndex, paragraphIndex, pageNumber])).toEqual([
      [1, 0, 7],
      [1, 2, 9],
    ]);
  });

  test("tells when the query is in the title or the author", () => {
    expect(searchBook(book("cartas", "Cartas a um Jovem Poeta"), cartas, "jovem").matchesBook).toBe(true);
    expect(searchBook(book("cartas", "Cartas", "Rainer Maria Rilke"), cartas, "rilke").matchesBook).toBe(true);
  });

  test("searches only the title and author of a book without text", () => {
    const result = searchBook(book("manuscrito", "Manuscrito sem solidão"), undefined, "solidao");

    expect(result).toMatchObject({ matchesBook: true, passages: [], passageCount: 0 });
  });

  test("lists only the first passages but counts them all", () => {
    const manyParagraphs: BookContent = {
      chapters: [
        {
          title: "Único",
          startPageNumber: 1,
          paragraphs: Array.from({ length: PASSAGES_SHOWN_PER_BOOK + 5 }, () => paragraph("solidão", 1)),
        },
      ],
    };

    const result = searchBook(book("longo", "Longo"), manyParagraphs, "solidao");

    expect(result.passages).toHaveLength(PASSAGES_SHOWN_PER_BOOK);
    expect(result.passageCount).toBe(PASSAGES_SHOWN_PER_BOOK + 5);
  });
});

describe("searchLibrary", () => {
  test("yields only the books where the query occurs, in the library's order", async () => {
    vi.mocked(listBooks).mockResolvedValue([book("cartas", "Cartas"), book("outro", "Outro"), book("solidao", "Solidão")]);
    vi.mocked(getBookContent).mockImplementation(async (bookId) => (bookId === "cartas" ? cartas : undefined));

    const results = [];
    for await (const result of searchLibrary("solidao", new AbortController().signal)) results.push(result);

    expect(results.map(({ book: { id }, matchesBook, passageCount }) => [id, matchesBook, passageCount])).toEqual([
      ["cartas", false, 2],
      ["solidao", true, 0],
    ]);
  });

  test("stops reading books once the search is aborted", async () => {
    vi.mocked(listBooks).mockResolvedValue([book("cartas", "Cartas"), book("outro", "Outro"), book("terceiro", "Terceiro")]);
    const searchController = new AbortController();
    vi.mocked(getBookContent).mockImplementation(async () => {
      searchController.abort();
      return cartas;
    });

    const results = [];
    for await (const result of searchLibrary("solidao", searchController.signal)) results.push(result);

    expect(results).toEqual([]);
    expect(getBookContent).toHaveBeenCalledTimes(1);
  });
});
