import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Activity } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getBook, getBookContent } from "@/lib/books/book-repository";
import type { Book, BookContent } from "@/lib/books/types";
import {
  getReadingProgress,
  saveReadingProgress,
} from "@/lib/reading/reading-progress-repository";
import { Reader } from "./reader";

let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({ useSearchParams: () => searchParams }));
vi.mock("@/lib/books/book-repository", () => ({ getBook: vi.fn(), getBookContent: vi.fn() }));
vi.mock("@/lib/reading/reading-progress-repository", () => ({
  getReadingProgress: vi.fn(),
  saveReadingProgress: vi.fn(),
}));

const book: Book = {
  id: "cartas",
  title: "Cartas a um Jovem Poeta",
  author: "Rainer Maria Rilke",
  pageCount: 148,
  fileName: "cartas.pdf",
  fileSize: 1024,
  coverImage: null,
  importedAt: 0,
};

const paragraph = (text: string, pageNumber: number) => ({ text, pageNumber, fontSize: 11 });

const content: BookContent = {
  chapters: [
    {
      title: "Carta I",
      startPageNumber: 3,
      paragraphs: [
        { text: "Carta I", pageNumber: 3, fontSize: 18 },
        paragraph("Você me pergunta se os seus versos são bons.", 3),
        paragraph("Ninguém pode aconselhá-lo ou ajudá-lo, ninguém.", 4),
      ],
    },
    {
      title: "Carta II",
      startPageNumber: 16,
      paragraphs: [
        paragraph("Primeiro parágrafo da segunda carta.", 16),
        paragraph("Segundo parágrafo da segunda carta.", 17),
        paragraph("Terceiro parágrafo da segunda carta.", 94),
        paragraph("Quarto parágrafo da segunda carta.", 95),
      ],
    },
  ],
};

function bookLoaded(loadedContent: BookContent = content, progress?: Awaited<ReturnType<typeof getReadingProgress>>) {
  vi.mocked(getBook).mockResolvedValue(book);
  vi.mocked(getBookContent).mockResolvedValue(loadedContent);
  vi.mocked(getReadingProgress).mockResolvedValue(progress);
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  searchParams = new URLSearchParams();
  vi.mocked(saveReadingProgress).mockImplementation(async (bookId, position) => ({
    ...position,
    bookId,
    updatedAt: 0,
  }));
  // jsdom does not implement scrolling.
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("Reader", () => {
  test("opens the first chapter without repeating its title and saves the position", async () => {
    bookLoaded();
    render(<Reader bookId="cartas" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Carta I" })).toBeDefined();
    expect(screen.getByText("Capítulo 1 de 2")).toBeDefined();
    expect(within(screen.getByRole("article")).queryAllByText("Carta I")).toHaveLength(1);
    expect(screen.getByText("Você me pergunta se os seus versos são bons.")).toBeDefined();
    expect(screen.getByText("p. 3 de 148")).toBeDefined();
    expect(screen.queryByRole("link", { name: /Capítulo anterior/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Próximo capítulo/ }).getAttribute("href")).toBe(
      "/books/cartas/read?chapter=2",
    );
    expect(screen.getByRole("link", { name: "Voltar para Cartas a um Jovem Poeta" }).getAttribute("href")).toBe(
      "/books/cartas",
    );
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
    expect(saveReadingProgress).toHaveBeenCalledWith("cartas", {
      chapterIndex: 0,
      paragraphIndex: 1,
      pageNumber: 3,
    });
  });

  test("opens the chapter requested in the URL", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Carta II" })).toBeDefined();
    expect(screen.getByRole("link", { name: /Capítulo anterior/ }).getAttribute("href")).toBe(
      "/books/cartas/read?chapter=1",
    );
    expect(screen.queryByRole("link", { name: /Próximo capítulo/ })).toBeNull();
  });

  test("resumes at the paragraph where the reader stopped", async () => {
    bookLoaded(content, { bookId: "cartas", chapterIndex: 1, paragraphIndex: 2, pageNumber: 94, updatedAt: 0 });
    render(<Reader bookId="cartas" />);

    const resumedParagraph = await screen.findByText("Terceiro parágrafo da segunda carta.");

    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts[0]).toBe(resumedParagraph);
    expect(screen.getByText("p. 94 de 148")).toBeDefined();
    expect(screen.getByText("64%")).toBeDefined();
  });

  test("saves the paragraph that reaches the reading line while scrolling", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    const paragraphs = await screen.findAllByText(/parágrafo da segunda carta/);
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(5000);
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    paragraphs.forEach((element, paragraphIndex) => {
      element.getBoundingClientRect = () => ({ top: -200 + paragraphIndex * 130 }) as DOMRect;
    });

    await act(async () => {
      fireEvent.scroll(window);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    expect(saveReadingProgress).toHaveBeenLastCalledWith("cartas", {
      chapterIndex: 1,
      paragraphIndex: 2,
      pageNumber: 94,
    });
    expect(screen.getByText("p. 94 de 148")).toBeDefined();
  });

  test("returns to the paragraph being read when the preserved reader is shown again", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    const { rerender } = render(
      <Activity mode="visible">
        <Reader bookId="cartas" />
      </Activity>,
    );
    const paragraphs = await screen.findAllByText(/parágrafo da segunda carta/);
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(5000);
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    paragraphs.forEach((element, paragraphIndex) => {
      element.getBoundingClientRect = () => ({ top: -200 + paragraphIndex * 130 }) as DOMRect;
    });
    await act(async () => {
      fireEvent.scroll(window);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    rerender(
      <Activity mode="hidden">
        <Reader bookId="cartas" />
      </Activity>,
    );
    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    rerender(
      <Activity mode="visible">
        <Reader bookId="cartas" />
      </Activity>,
    );

    await vi.waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalled());
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(paragraphs[2]);
  });

  test("ignores scrolling that reaches the reader while it is hidden", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findAllByText(/parágrafo da segunda carta/);
    vi.mocked(saveReadingProgress).mockClear();
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([] as unknown as DOMRectList);

    await act(async () => {
      fireEvent.scroll(window);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    expect(saveReadingProgress).not.toHaveBeenCalled();
  });

  test("treats the end of the page as the last paragraph of the chapter", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findAllByText(/parágrafo da segunda carta/);
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(window.innerHeight);
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);

    await act(async () => {
      fireEvent.scroll(window);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    expect(saveReadingProgress).toHaveBeenLastCalledWith("cartas", {
      chapterIndex: 1,
      paragraphIndex: 3,
      pageNumber: 95,
    });
  });

  test("points to the original pages when the PDF has no text", async () => {
    bookLoaded({ chapters: [] });
    render(<Reader bookId="cartas" />);

    expect(await screen.findByText(/só pode ser lido nas páginas originais/)).toBeDefined();
    expect(screen.getByRole("link", { name: "Voltar ao livro" }).getAttribute("href")).toBe("/books/cartas");
  });

  test("explains when the book is not in this browser", async () => {
    vi.mocked(getBook).mockResolvedValue(undefined);
    vi.mocked(getBookContent).mockResolvedValue(undefined);
    vi.mocked(getReadingProgress).mockResolvedValue(undefined);
    render(<Reader bookId="desconhecido" />);

    expect(await screen.findByText(/não está neste navegador/)).toBeDefined();
    expect(screen.getByRole("link", { name: "Ir para a biblioteca" }).getAttribute("href")).toBe("/");
  });
});
