import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Activity } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getBook, getBookContent } from "@/lib/books/book-repository";
import type { Book, BookContent } from "@/lib/books/types";
import { addBookmark, listBookmarks, removeBookmark } from "@/lib/reading/bookmark-repository";
import { listHighlights, removeHighlight, saveHighlight } from "@/lib/reading/highlight-repository";
import {
  getReadingProgress,
  saveReadingProgress,
} from "@/lib/reading/reading-progress-repository";
import { Reader } from "./reader";

let searchParams = new URLSearchParams();

const router = { push: vi.fn(), replace: vi.fn() };

vi.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => searchParams }));
vi.mock("@/lib/books/book-repository", () => ({ getBook: vi.fn(), getBookContent: vi.fn() }));
vi.mock("@/lib/reading/bookmark-repository", () => ({
  listBookmarks: vi.fn(),
  addBookmark: vi.fn(),
  removeBookmark: vi.fn(),
}));
vi.mock("@/lib/reading/highlight-repository", () => ({
  listHighlights: vi.fn(),
  saveHighlight: vi.fn(),
  removeHighlight: vi.fn(),
}));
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

function openingScrollCount() {
  return (
    vi.mocked(window.scrollTo).mock.calls.length +
    vi.mocked(Element.prototype.scrollIntoView).mock.calls.length
  );
}

/**
 * Waits for a chapter's opening scroll. It runs together with the rest of the reader's
 * mount effects, so the scroll listener is in place and the first position is saved.
 */
async function waitForChapterToOpen(scrollsBefore = 0) {
  await vi.waitFor(() => expect(openingScrollCount()).toBeGreaterThan(scrollsBefore));
}

/** Selects text across the given elements, as dragging over it would. */
function selectText(startElement: HTMLElement, startOffset: number, endElement: HTMLElement, endOffset: number) {
  const range = document.createRange();
  range.setStart(startElement.firstChild as Node, startOffset);
  range.setEnd(endElement.firstChild as Node, endOffset);
  const selection = document.getSelection() as Selection;
  selection.removeAllRanges();
  selection.addRange(range);
  document.dispatchEvent(new Event("selectionchange"));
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
  vi.mocked(listBookmarks).mockResolvedValue([]);
  vi.mocked(addBookmark).mockImplementation(async (bookId, pageNumber) => ({ bookId, pageNumber, createdAt: 0 }));
  vi.mocked(removeBookmark).mockResolvedValue();
  vi.mocked(listHighlights).mockResolvedValue([]);
  vi.mocked(saveHighlight).mockResolvedValue();
  vi.mocked(removeHighlight).mockResolvedValue();
  // jsdom does not implement layout.
  Range.prototype.getBoundingClientRect = () => new DOMRect(100, 300, 200, 40);
  // jsdom does not implement scrolling.
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

describe("Reader", () => {
  test("opens the first chapter without repeating its title and saves the position", async () => {
    bookLoaded();
    render(<Reader bookId="cartas" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Carta I" })).toBeDefined();
    await waitForChapterToOpen();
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
    await waitForChapterToOpen();

    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts[0]).toBe(resumedParagraph);
    expect(screen.getByText("p. 94 de 148")).toBeDefined();
    expect(screen.getByText("64%")).toBeDefined();
  });

  test("saves the paragraph that reaches the reading line while scrolling", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    const paragraphs = await screen.findAllByText(/parágrafo da segunda carta/);
    await waitForChapterToOpen();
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

  test("keeps a resumed position, such as a page of the original PDF, until the reader moves on", async () => {
    bookLoaded(content, { bookId: "cartas", chapterIndex: 1, paragraphIndex: 2, pageNumber: 95, updatedAt: 0 });
    render(<Reader bookId="cartas" />);
    const paragraphs = await screen.findAllByText(/parágrafo da segunda carta/);
    await waitForChapterToOpen();

    expect(saveReadingProgress).not.toHaveBeenCalled();

    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(5000);
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    paragraphs.forEach((element, paragraphIndex) => {
      element.getBoundingClientRect = () => ({ top: -70 + paragraphIndex * 130 }) as DOMRect;
    });
    await act(async () => {
      fireEvent.scroll(window);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    expect(saveReadingProgress).toHaveBeenLastCalledWith(
      "cartas",
      expect.objectContaining({ chapterIndex: 1, paragraphIndex: 1 }),
    );
  });

  test("keeps the paragraph scrolled to the reading line when it lands a fraction below it", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    const paragraphs = await screen.findAllByText(/parágrafo da segunda carta/);
    await waitForChapterToOpen();
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(5000);
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    paragraphs.forEach((element, paragraphIndex) => {
      element.getBoundingClientRect = () => ({ top: -163.6 + paragraphIndex * 130 }) as DOMRect;
    });

    await act(async () => {
      fireEvent.scroll(window);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    expect(saveReadingProgress).toHaveBeenLastCalledWith(
      "cartas",
      expect.objectContaining({ paragraphIndex: 2 }),
    );
  });

  test("reopens at the progress saved while the preserved reader was hidden", async () => {
    bookLoaded();
    const renderReader = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Reader bookId="cartas" />
      </Activity>
    );
    const { rerender } = render(renderReader("visible"));
    await screen.findByRole("heading", { level: 1, name: "Carta I" });
    await waitForChapterToOpen();

    rerender(renderReader("hidden"));
    vi.mocked(getReadingProgress).mockResolvedValue({
      bookId: "cartas",
      chapterIndex: 1,
      paragraphIndex: 2,
      pageNumber: 94,
      updatedAt: 0,
    });
    vi.mocked(saveReadingProgress).mockClear();
    rerender(renderReader("visible"));

    expect(await screen.findByRole("heading", { level: 1, name: "Carta II" })).toBeDefined();
    await vi.waitFor(() =>
      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(
        screen.getByText("Terceiro parágrafo da segunda carta."),
      ),
    );
    expect(vi.mocked(saveReadingProgress).mock.calls.map(([, position]) => position.chapterIndex)).not.toContain(0);
  });

  test("opens at the top a chapter the reader moved away from", async () => {
    searchParams = new URLSearchParams("chapter=1");
    bookLoaded(content, { bookId: "cartas", chapterIndex: 0, paragraphIndex: 2, pageNumber: 4, updatedAt: 0 });
    const { rerender } = render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta I" });
    await waitForChapterToOpen();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);

    searchParams = new URLSearchParams("chapter=2");
    rerender(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen(1);
    searchParams = new URLSearchParams("chapter=1");
    vi.mocked(window.scrollTo).mockClear();
    rerender(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta I" });
    await waitForChapterToOpen(1);

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
    expect(saveReadingProgress).toHaveBeenLastCalledWith("cartas", {
      chapterIndex: 0,
      paragraphIndex: 1,
      pageNumber: 3,
    });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  test("ignores scrolling that reaches the reader while it is hidden", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findAllByText(/parágrafo da segunda carta/);
    await waitForChapterToOpen();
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
    await waitForChapterToOpen();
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

  test("lists the chapters in the table of contents and marks the one being read", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();

    fireEvent.click(screen.getByRole("button", { name: "Sumário" }));

    const contents = within(screen.getByRole("dialog", { name: "Sumário" }));
    expect(contents.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Carta I p. 3",
      "Carta II p. 16",
    ]);
    expect(contents.getByRole("button", { name: /^Carta II/ }).getAttribute("aria-current")).toBe("true");
    expect(contents.getByRole("button", { name: /^Carta I p/ }).hasAttribute("aria-current")).toBe(false);
  });

  test("opens another chapter from the table of contents and closes it", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();

    fireEvent.click(screen.getByRole("button", { name: "Sumário" }));
    fireEvent.click(screen.getByRole("button", { name: /^Carta I p/ }));

    expect(router.push).toHaveBeenCalledWith("/books/cartas/read?chapter=1");
    expect(screen.queryByRole("dialog", { name: "Sumário" })).toBeNull();
  });

  test("goes back to the top of the chapter being read when it is chosen", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();
    vi.mocked(window.scrollTo).mockClear();

    fireEvent.click(screen.getByRole("button", { name: "Sumário" }));
    fireEvent.click(screen.getByRole("button", { name: /^Carta II/ }));

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
    expect(router.push).not.toHaveBeenCalled();
  });

  test("marks the page of the paragraph being read and unmarks it", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();
    const bookmarkButton = screen.getByRole("button", { name: "Marcar esta página" });

    await act(async () => fireEvent.click(bookmarkButton));
    expect(addBookmark).toHaveBeenCalledWith("cartas", 16);
    expect(bookmarkButton.getAttribute("aria-pressed")).toBe("true");

    await act(async () => fireEvent.click(bookmarkButton));
    expect(removeBookmark).toHaveBeenCalledWith("cartas", 16);
    expect(bookmarkButton.getAttribute("aria-pressed")).toBe("false");
  });

  test("lists the bookmarks in the drawer and opens their page", async () => {
    vi.mocked(listBookmarks).mockResolvedValue([{ bookId: "cartas", pageNumber: 94, createdAt: 0 }]);
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta I" });
    await waitForChapterToOpen();

    fireEvent.click(screen.getByRole("button", { name: "Sumário" }));
    const bookmarks = within(screen.getByRole("region", { name: "Marcadores" }));
    fireEvent.click(await bookmarks.findByRole("button", { name: "Carta II p. 94" }));

    expect(router.push).toHaveBeenCalledWith("/books/cartas/read?page=94");
  });

  test("highlights the passage the reader selects", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();

    selectText(screen.getByText("Primeiro parágrafo da segunda carta."), 9, screen.getByText("Segundo parágrafo da segunda carta."), 7);
    const highlightButton = await screen.findByRole("button", { name: "Destacar" });
    await act(async () => fireEvent.click(highlightButton));

    expect(saveHighlight).toHaveBeenCalledWith(
      expect.objectContaining({
        bookId: "cartas",
        chapterIndex: 1,
        start: { paragraphIndex: 0, offset: 9 },
        end: { paragraphIndex: 1, offset: 7 },
        text: "parágrafo da segunda carta.\nSegundo",
        pageNumber: 16,
      }),
      [],
    );
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(
      Array.from(document.querySelectorAll("mark"), (mark) => mark.textContent),
    ).toEqual(["parágrafo da segunda carta.", "Segundo"]);
  });

  test("removes a highlight the reader activates", async () => {
    searchParams = new URLSearchParams("chapter=2");
    vi.mocked(listHighlights).mockResolvedValue([
      {
        bookId: "cartas",
        id: "segundo",
        chapterIndex: 1,
        start: { paragraphIndex: 1, offset: 0 },
        end: { paragraphIndex: 1, offset: 7 },
        text: "Segundo",
        pageNumber: 17,
        createdAt: 0,
      },
    ]);
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();
    const mark = await screen.findByText("Segundo");

    fireEvent.keyDown(mark, { key: "Enter" });
    await screen.findByRole("button", { name: "Remover destaque" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Nota" }));

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(document.activeElement).toBe(mark);

    fireEvent.click(mark);
    await act(async () => fireEvent.click(await screen.findByRole("button", { name: "Remover destaque" })));

    expect(removeHighlight).toHaveBeenCalledWith("cartas", "segundo");
    expect(screen.queryByText("Segundo")).toBeNull();
    // Focus stays in the text, at the paragraph that held the highlight.
    expect(document.activeElement).toBe(screen.getByText("Segundo parágrafo da segunda carta."));
  });

  test("writes a note on the passage the reader selects, highlighting it", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();

    selectText(screen.getByText("Primeiro parágrafo da segunda carta."), 0, screen.getByText("Primeiro parágrafo da segunda carta."), 8);
    fireEvent.click(await screen.findByRole("button", { name: "Nota" }));
    const dialog = within(screen.getByRole("dialog", { name: "Nova nota" }));
    expect(dialog.getByText("“Primeiro”")).toBeDefined();
    expect(saveHighlight).not.toHaveBeenCalled();

    fireEvent.change(dialog.getByRole("textbox", { name: "Sua nota" }), { target: { value: " Começo da carta. " } });
    await act(async () => fireEvent.click(dialog.getByRole("button", { name: "Salvar" })));

    expect(saveHighlight).toHaveBeenCalledWith(
      expect.objectContaining({ text: "Primeiro", note: "Começo da carta.", start: { paragraphIndex: 0, offset: 0 } }),
      [],
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    const mark = screen.getByText("Primeiro");
    expect(mark.tagName).toBe("MARK");
    expect(mark.className).toContain("decoration-dotted");
    expect(document.activeElement).toBe(mark);
  });

  test("highlights nothing when the note on a selection is cancelled", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();

    selectText(screen.getByText("Primeiro parágrafo da segunda carta."), 0, screen.getByText("Primeiro parágrafo da segunda carta."), 8);
    fireEvent.click(await screen.findByRole("button", { name: "Nota" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(saveHighlight).not.toHaveBeenCalled();
    expect(document.querySelector("mark")).toBeNull();
    expect(document.activeElement).toBe(screen.getByText("Primeiro parágrafo da segunda carta."));
  });

  test("edits the note of a highlight and removes it when left blank", async () => {
    searchParams = new URLSearchParams("chapter=2");
    vi.mocked(listHighlights).mockResolvedValue([
      {
        bookId: "cartas",
        id: "segundo",
        chapterIndex: 1,
        start: { paragraphIndex: 1, offset: 0 },
        end: { paragraphIndex: 1, offset: 7 },
        text: "Segundo",
        pageNumber: 17,
        createdAt: 0,
        note: "Uma nota antiga.",
      },
    ]);
    bookLoaded();
    render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();

    fireEvent.keyDown(await screen.findByText("Segundo"), { key: "Enter" });
    fireEvent.click(await screen.findByRole("button", { name: "Editar nota" }));
    const dialog = within(screen.getByRole("dialog", { name: "Editar nota" }));
    const note = dialog.getByRole("textbox", { name: "Sua nota" }) as HTMLTextAreaElement;
    expect(note.value).toBe("Uma nota antiga.");
    expect(dialog.getByText("Deixe em branco para apagar a nota.")).toBeDefined();

    fireEvent.change(note, { target: { value: "  " } });
    await act(async () => fireEvent.keyDown(note, { key: "Enter", ctrlKey: true }));

    expect(saveHighlight).toHaveBeenCalledWith(expect.not.objectContaining({ note: expect.anything() }), []);
    expect(saveHighlight).toHaveBeenCalledWith(expect.objectContaining({ id: "segundo", text: "Segundo" }), []);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Segundo").className).not.toContain("decoration-dotted");
  });

  test("opens a page asked for within a chapter in that chapter, even where the previous one ends", async () => {
    const sharingPage: BookContent = {
      chapters: [
        { ...content.chapters[0], paragraphs: [...content.chapters[0].paragraphs, paragraph("Fim da primeira carta.", 16)] },
        content.chapters[1],
      ],
    };
    searchParams = new URLSearchParams("chapter=2&page=16");
    bookLoaded(sharingPage);
    render(<Reader bookId="cartas" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Carta II" })).toBeDefined();
    await vi.waitFor(() =>
      expect(saveReadingProgress).toHaveBeenCalledWith("cartas", { chapterIndex: 1, paragraphIndex: 0, pageNumber: 16 }),
    );
    expect(router.replace).toHaveBeenCalledWith("/books/cartas/read?chapter=2", { scroll: false });
  });

  test("opens a page asked for in the URL, saves it and keeps only its chapter in the URL", async () => {
    searchParams = new URLSearchParams("page=95");
    bookLoaded();
    render(<Reader bookId="cartas" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Carta II" })).toBeDefined();
    await waitForChapterToOpen();
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(
      screen.getByText("Quarto parágrafo da segunda carta."),
    );
    expect(saveReadingProgress).toHaveBeenCalledWith("cartas", { chapterIndex: 1, paragraphIndex: 3, pageNumber: 95 });
    expect(screen.getByRole("button", { name: "Marcar esta página" }).title).toBe("Marcar a p. 95");
    expect(router.replace).toHaveBeenCalledWith("/books/cartas/read?chapter=2", { scroll: false });
  });

  test("opens a page of the chapter being read there", async () => {
    searchParams = new URLSearchParams("chapter=2");
    bookLoaded();
    const { rerender } = render(<Reader bookId="cartas" />);
    await screen.findByRole("heading", { level: 1, name: "Carta II" });
    await waitForChapterToOpen();
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();

    searchParams = new URLSearchParams("page=94");
    rerender(<Reader bookId="cartas" />);

    await vi.waitFor(() =>
      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(
        screen.getByText("Terceiro parágrafo da segunda carta."),
      ),
    );
  });

  test("points to the original pages when the PDF has no text", async () => {
    bookLoaded({ chapters: [] });
    render(<Reader bookId="cartas" />);

    expect(await screen.findByText(/só pode ser lido nas páginas originais/)).toBeDefined();
    expect(screen.getByRole("link", { name: "Abrir PDF original" }).getAttribute("href")).toBe(
      "/books/cartas/original",
    );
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
