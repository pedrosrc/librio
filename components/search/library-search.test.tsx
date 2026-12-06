import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getBookContent, listBooks } from "@/lib/books/book-repository";
import type { Book, BookContent } from "@/lib/books/types";
import { LibrarySearch } from "./library-search";

let searchParams = new URLSearchParams();
const router = { replace: vi.fn() };

vi.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => searchParams }));
vi.mock("@/lib/books/book-repository", () => ({ listBooks: vi.fn(), getBookContent: vi.fn() }));

function book(id: string, title: string, author: string | null): Book {
  return { id, title, author, pageCount: 20, fileName: `${id}.pdf`, fileSize: 1, coverImage: null, importedAt: 0 };
}

const paragraph = (text: string, pageNumber: number) => ({ text, pageNumber, fontSize: 11 });

const contents: Record<string, BookContent> = {
  cartas: {
    chapters: [
      { title: "Carta I", startPageNumber: 3, paragraphs: [paragraph("Ninguém pode aconselhá-lo.", 3)] },
      { title: "Carta II", startPageNumber: 9, paragraphs: [paragraph("Ame a sua solidão.", 9), paragraph("A solidão é grande.", 11)] },
    ],
  },
  ensaios: {
    chapters: [{ title: "Prefácio", startPageNumber: 1, paragraphs: [paragraph("Sobre a SOLIDAO das casas.", 2)] }],
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  searchParams = new URLSearchParams();
  vi.mocked(listBooks).mockResolvedValue([
    book("cartas", "Cartas a um Jovem Poeta", "Rainer Maria Rilke"),
    book("ensaios", "Ensaios sobre a solidão", null),
    book("manuscrito", "Manuscrito", null),
  ]);
  vi.mocked(getBookContent).mockImplementation(async (bookId) => contents[bookId]);
});

describe("LibrarySearch", () => {
  test("lists the books and the passages where the query in the URL occurs, ignoring accents", async () => {
    searchParams = new URLSearchParams("q=solidao");
    render(<LibrarySearch />);

    expect(await screen.findByText("2 livros · 3 trechos")).toBeDefined();
    expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("solidao");

    const books = within(screen.getByRole("region", { name: "Livros" }));
    expect(books.getByRole("link", { name: "Ensaios sobre a solidão" }).getAttribute("href")).toBe("/books/ensaios");

    const passages = within(screen.getByRole("region", { name: "Trechos" }));
    expect(passages.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Todos (3)",
      "Cartas a um Jovem Poeta (2)",
      "Ensaios sobre a solidão (1)",
    ]);
    const cartas = within(passages.getByRole("article", { name: "Cartas a um Jovem Poeta" }));
    expect(cartas.getByText("Rainer Maria Rilke · 2 trechos")).toBeDefined();
    expect(
      cartas.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Cartas a um Jovem Poeta", "/books/cartas"],
      ["Carta II · p. 9", "/books/cartas/read?chapter=2&page=9"],
      ["Carta II · p. 11", "/books/cartas/read?chapter=2&page=11"],
    ]);
    expect(Array.from(document.querySelectorAll("[role=tabpanel] mark"), (mark) => mark.textContent)).toEqual([
      "solidão",
      "solidão",
      "SOLIDAO",
    ]);
  });

  test("shows the passages of one book from its tab", async () => {
    searchParams = new URLSearchParams("q=solidao");
    render(<LibrarySearch />);
    await screen.findByText("2 livros · 3 trechos");

    fireEvent.click(screen.getByRole("tab", { name: "Ensaios sobre a solidão (1)" }));

    const panel = within(screen.getByRole("tabpanel", { name: "Ensaios sobre a solidão (1)" }));
    expect(panel.getAllByRole("article").map((article) => article.getAttribute("aria-label"))).toEqual([
      "Ensaios sobre a solidão",
    ]);
  });

  test("asks for a longer query instead of searching a single letter", () => {
    searchParams = new URLSearchParams("q=s");
    render(<LibrarySearch />);

    expect(screen.getByText("Digite ao menos 2 letras para buscar.")).toBeDefined();
    expect(listBooks).not.toHaveBeenCalled();
  });

  test("searches what the reader types once they pause, keeping it in the URL", async () => {
    render(<LibrarySearch />);
    const searchbox = screen.getByRole("searchbox");

    fireEvent.change(searchbox, { target: { value: "ril" } });
    fireEvent.change(searchbox, { target: { value: "rilke" } });
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/search?q=rilke", { scroll: false }));
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  test("searches right away when the reader submits the query", () => {
    render(<LibrarySearch />);
    const searchbox = screen.getByRole("searchbox");

    fireEvent.change(searchbox, { target: { value: "jovem poeta" } });
    fireEvent.submit(searchbox);

    expect(router.replace).toHaveBeenCalledWith("/search?q=jovem%20poeta", { scroll: false });
  });

  test("says when nothing is found", async () => {
    searchParams = new URLSearchParams("q=xyz");
    render(<LibrarySearch />);

    expect(await screen.findByText("Nada encontrado para “xyz”.")).toBeDefined();
    expect(screen.queryByRole("region")).toBeNull();
  });

  test("clears the query and returns focus to the field", async () => {
    searchParams = new URLSearchParams("q=rilke");
    render(<LibrarySearch />);
    await screen.findByText("1 livro");

    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));

    const searchbox = screen.getByRole<HTMLInputElement>("searchbox");
    expect(searchbox.value).toBe("");
    expect(document.activeElement).toBe(searchbox);
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/search", { scroll: false }));
  });

  test("explains when the library cannot be searched", async () => {
    searchParams = new URLSearchParams("q=rilke");
    vi.mocked(listBooks).mockRejectedValue(new Error("blocked"));
    render(<LibrarySearch />);

    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível buscar");
  });

  test("stops searching for a query once it changes", async () => {
    const readBooks: string[] = [];
    let finishFirstRead = () => {};
    vi.mocked(getBookContent).mockImplementation((bookId) => {
      readBooks.push(`${searchParams.get("q")}:${bookId}`);
      if (readBooks.length > 1) return Promise.resolve(contents[bookId]);
      // The first book is still being read when the query changes.
      return new Promise((resolve) => {
        finishFirstRead = () => resolve(contents[bookId]);
      });
    });
    searchParams = new URLSearchParams("q=xyz");
    const { rerender } = render(<LibrarySearch />);
    await vi.waitFor(() => expect(readBooks).toEqual(["xyz:cartas"]));

    searchParams = new URLSearchParams("q=abc");
    rerender(<LibrarySearch />);
    finishFirstRead();

    expect(await screen.findByText("Nada encontrado para “abc”.")).toBeDefined();
    expect(readBooks).toEqual(["xyz:cartas", "abc:cartas", "abc:ensaios", "abc:manuscrito"]);
  });

  test("follows a query changed by navigating", async () => {
    searchParams = new URLSearchParams("q=rilke");
    const { rerender } = render(<LibrarySearch />);
    await screen.findByText("1 livro");

    searchParams = new URLSearchParams("q=carta");
    await act(async () => rerender(<LibrarySearch />));

    expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("carta");
    expect(await screen.findByText("1 livro")).toBeDefined();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
