import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { deleteBook, getBook, getBookContent } from "@/lib/books/book-repository";
import { listBookmarks, removeBookmark } from "@/lib/reading/bookmark-repository";
import { getReadingProgress } from "@/lib/reading/reading-progress-repository";
import type { Book, BookContent } from "@/lib/books/types";
import { formatFileSize } from "./book-colophon";
import { BookDetails } from "./book-details";

const replaceRoute = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: replaceRoute }) }));
vi.mock("@/lib/books/book-repository", () => ({
  getBook: vi.fn(),
  getBookContent: vi.fn(),
  deleteBook: vi.fn(),
}));
vi.mock("@/lib/reading/reading-progress-repository", () => ({
  getReadingProgress: vi.fn(async () => undefined),
}));
vi.mock("@/lib/reading/bookmark-repository", () => ({
  listBookmarks: vi.fn(),
  removeBookmark: vi.fn(),
}));

const book: Book = {
  id: "cartas",
  title: "Cartas a um Jovem Poeta",
  author: "Rainer Maria Rilke",
  pageCount: 148,
  fileName: "cartas.pdf",
  fileSize: 2.5 * 1024 * 1024,
  coverImage: null,
  importedAt: Date.parse("2026-11-18T12:00:00Z"),
};

const content: BookContent = {
  chapters: [
    { title: "Carta I", startPageNumber: 3, paragraphs: [] },
    { title: "Carta II", startPageNumber: 16, paragraphs: [] },
  ],
};

function bookLoaded(loadedBook: Book | undefined, loadedContent?: BookContent) {
  vi.mocked(getBook).mockResolvedValue(loadedBook);
  vi.mocked(getBookContent).mockResolvedValue(loadedContent);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listBookmarks).mockResolvedValue([]);
  vi.mocked(removeBookmark).mockResolvedValue();
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

describe("BookDetails", () => {
  test("presents the book with its colophon, actions and table of contents", async () => {
    bookLoaded(book, content);
    render(<BookDetails bookId="cartas" />);

    expect(screen.getByRole("status").textContent).toBe("Abrindo o livro…");
    expect(await screen.findByRole("heading", { level: 1, name: book.title })).toBeDefined();
    expect(screen.getByText("Volume · 2 capítulos")).toBeDefined();
    expect(screen.getByText("148 páginas")).toBeDefined();
    expect(screen.getByText("PDF · Refluível")).toBeDefined();
    expect(screen.getByText("18 de nov. de 2026")).toBeDefined();
    expect(screen.getByText("2,5 MB")).toBeDefined();
    expect(screen.getByRole("link", { name: "Começar a ler" }).getAttribute("href")).toBe(
      "/books/cartas/read",
    );
    expect(screen.getByRole("link", { name: "Abrir PDF original" }).getAttribute("href")).toBe(
      "/books/cartas/original",
    );

    const tableOfContents = within(screen.getByRole("region", { name: "Sumário" }));
    expect(
      tableOfContents
        .getAllByRole("link")
        .map((entry) => [entry.textContent, entry.getAttribute("href")]),
    ).toEqual([
      ["Carta Ip. 3", "/books/cartas/read?chapter=1"],
      ["Carta IIp. 16", "/books/cartas/read?chapter=2"],
    ]);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  test("invites the reader to continue where they stopped", async () => {
    bookLoaded(book, content);
    vi.mocked(getReadingProgress).mockResolvedValueOnce({
      bookId: "cartas",
      chapterIndex: 1,
      paragraphIndex: 4,
      pageNumber: 94,
      updatedAt: 0,
    });
    render(<BookDetails bookId="cartas" />);

    expect(
      (await screen.findByRole("link", { name: "Continuar lendo" })).getAttribute("href"),
    ).toBe("/books/cartas/read?chapter=2");
    expect(screen.getByText("Você parou em Carta II · p. 94")).toBeDefined();
    expect(screen.getByText("64%")).toBeDefined();
    expect(screen.getByRole("progressbar", { name: "Progresso de leitura" }).getAttribute("aria-valuenow")).toBe("64");
  });

  test("offers only the original pages for a PDF without selectable text", async () => {
    bookLoaded({ ...book, author: null }, { chapters: [] });
    render(<BookDetails bookId="cartas" />);

    expect(await screen.findByText("PDF original")).toBeDefined();
    expect(screen.queryByRole("link", { name: "Começar a ler" })).toBeNull();
    expect(screen.getByRole("link", { name: "Abrir PDF original" })).toBeDefined();
    expect(screen.getByText(/não tem texto selecionável/)).toBeDefined();
  });

  test("shows the page where the reader stopped in a PDF without text", async () => {
    bookLoaded(book, { chapters: [] });
    vi.mocked(getReadingProgress).mockResolvedValueOnce({
      bookId: "cartas",
      chapterIndex: 0,
      paragraphIndex: 0,
      pageNumber: 37,
      updatedAt: 0,
    });
    render(<BookDetails bookId="cartas" />);

    expect(await screen.findByText("Você parou na p. 37")).toBeDefined();
    expect(screen.getByText("25%")).toBeDefined();
  });

  test("lists the bookmarked pages, opening them in the reflowed text, and removes them", async () => {
    bookLoaded(book, content);
    vi.mocked(listBookmarks).mockResolvedValue([
      { bookId: "cartas", pageNumber: 2, createdAt: 0 },
      { bookId: "cartas", pageNumber: 94, createdAt: 0 },
    ]);
    render(<BookDetails bookId="cartas" />);

    const bookmarks = within(await screen.findByRole("region", { name: "Marcadores" }));
    await bookmarks.findByRole("link", { name: "Carta II p. 94" });
    expect(
      bookmarks.getAllByRole("link").map((entry) => [entry.textContent, entry.getAttribute("href")]),
    ).toEqual([
      ["Página 2 p. 2", "/books/cartas/read?page=2"],
      ["Carta II p. 94", "/books/cartas/read?page=94"],
    ]);

    fireEvent.click(bookmarks.getByRole("button", { name: "Remover o marcador da p. 2" }));

    await vi.waitFor(() => expect(bookmarks.queryByRole("link", { name: "Página 2 p. 2" })).toBeNull());
    expect(removeBookmark).toHaveBeenCalledWith("cartas", 2);
  });

  test("opens the bookmarked pages of a PDF without text in the original pages", async () => {
    bookLoaded(book, { chapters: [] });
    vi.mocked(listBookmarks).mockResolvedValue([{ bookId: "cartas", pageNumber: 7, createdAt: 0 }]);
    render(<BookDetails bookId="cartas" />);

    const bookmarks = within(await screen.findByRole("region", { name: "Marcadores" }));
    expect(
      (await bookmarks.findByRole("link", { name: "Página 7 p. 7" })).getAttribute("href"),
    ).toBe("/books/cartas/original?page=7");
  });

  test("invites to bookmark pages when there are none", async () => {
    bookLoaded(book, content);
    render(<BookDetails bookId="cartas" />);

    const bookmarks = within(await screen.findByRole("region", { name: "Marcadores" }));
    expect(bookmarks.getByText(/Nenhuma página marcada ainda/)).toBeDefined();
  });

  test("explains when the book is not in this browser", async () => {
    bookLoaded(undefined);
    render(<BookDetails bookId="desconhecido" />);

    expect(await screen.findByRole("heading", { name: "Livro não encontrado" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Biblioteca" }).getAttribute("href")).toBe("/");
  });

  test("explains when the library cannot be opened", async () => {
    vi.mocked(getBook).mockRejectedValue(new Error("IndexedDB indisponível"));
    vi.mocked(getBookContent).mockResolvedValue(undefined);
    render(<BookDetails bookId="cartas" />);

    expect((await screen.findByRole("alert")).textContent).toMatch(/Não foi possível abrir este livro/);
  });

  test("deletes the book after confirmation and returns to the library", async () => {
    bookLoaded(book, content);
    vi.mocked(deleteBook).mockResolvedValue();
    render(<BookDetails bookId="cartas" />);

    fireEvent.click(await screen.findByRole("button", { name: "Excluir" }));
    const dialog = within(screen.getByRole("dialog", { name: "Excluir este livro?" }));
    fireEvent.click(dialog.getByRole("button", { name: "Excluir livro" }));

    await vi.waitFor(() => expect(replaceRoute).toHaveBeenCalledWith("/"));
    expect(deleteBook).toHaveBeenCalledWith("cartas");
  });

  test("keeps the book when the reader cancels the deletion", async () => {
    bookLoaded(book, content);
    render(<BookDetails bookId="cartas" />);

    fireEvent.click(await screen.findByRole("button", { name: "Excluir" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(deleteBook).not.toHaveBeenCalled();
  });

  test("reports a failed deletion inside the dialog", async () => {
    bookLoaded(book, content);
    vi.mocked(deleteBook).mockRejectedValue(new Error("falhou"));
    render(<BookDetails bookId="cartas" />);

    fireEvent.click(await screen.findByRole("button", { name: "Excluir" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir livro" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Não foi possível excluir o livro. Tente de novo.",
    );
    expect(replaceRoute).not.toHaveBeenCalled();
  });
});

describe("formatFileSize", () => {
  test.each([
    [512, "0,5 KB"],
    [0, "0,1 KB"],
    [300 * 1024, "300 KB"],
    [1024 * 1024, "1 MB"],
    [42.25 * 1024 * 1024, "42,3 MB"],
  ])("formats %i bytes as %s", (bytes, formatted) => {
    expect(formatFileSize(bytes)).toBe(formatted);
  });
});
