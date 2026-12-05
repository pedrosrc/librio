import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getBook, getBookContent, getBookFile } from "@/lib/books/book-repository";
import type { Book, BookContent } from "@/lib/books/types";
import { openPdfDocument } from "@/lib/pdf/open-pdf-document";
import { addBookmark, listBookmarks, removeBookmark } from "@/lib/reading/bookmark-repository";
import { getReadingProgress, saveReadingProgress } from "@/lib/reading/reading-progress-repository";
import type { ReadingProgress } from "@/lib/reading/types";
import { OriginalReader } from "./original-reader";

let searchParams = new URLSearchParams();

const router = { push: vi.fn(), replace: vi.fn() };

vi.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => searchParams }));
vi.mock("@/lib/books/book-repository", () => ({
  getBook: vi.fn(),
  getBookContent: vi.fn(),
  getBookFile: vi.fn(),
}));
vi.mock("@/lib/reading/reading-progress-repository", () => ({
  getReadingProgress: vi.fn(),
  saveReadingProgress: vi.fn(),
}));
vi.mock("@/lib/pdf/open-pdf-document", () => ({ openPdfDocument: vi.fn() }));
vi.mock("@/lib/reading/bookmark-repository", () => ({
  listBookmarks: vi.fn(),
  addBookmark: vi.fn(),
  removeBookmark: vi.fn(),
}));

const PAGE_COUNT = 5;

const book: Book = {
  id: "cartas",
  title: "Cartas a um Jovem Poeta",
  author: null,
  pageCount: PAGE_COUNT,
  fileName: "cartas.pdf",
  fileSize: 1024,
  coverImage: null,
  importedAt: 0,
};

const paragraph = (pageNumber: number) => ({ text: `Texto da página ${pageNumber}`, pageNumber, fontSize: 11 });

const content: BookContent = {
  chapters: [
    { title: "Carta I", startPageNumber: 1, paragraphs: [paragraph(1), paragraph(2)] },
    { title: "Carta II", startPageNumber: 3, paragraphs: [paragraph(3), paragraph(4), paragraph(5)] },
  ],
};

const renderPage = vi.fn();
const cancelRender = vi.fn();
const closeDocument = vi.fn(async () => {});

const pdfDocument = {
  numPages: PAGE_COUNT,
  getPage: vi.fn(async () => ({
    getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }),
    render: (parameters: unknown) => {
      renderPage(parameters);
      return { promise: Promise.resolve(), cancel: cancelRender };
    },
  })),
};

/** Lets tests decide which pages are near the viewport. */
class FakeIntersectionObserver {
  static instances = new Map<Element, FakeIntersectionObserver>();

  constructor(private readonly callback: IntersectionObserverCallback) {}

  observe(element: Element) {
    FakeIntersectionObserver.instances.set(element, this);
  }

  disconnect() {}

  static setNearViewport(element: Element, isIntersecting: boolean) {
    const observer = FakeIntersectionObserver.instances.get(element);
    observer?.callback([{ isIntersecting } as IntersectionObserverEntry], observer as unknown as IntersectionObserver);
  }
}

function bookLoaded(loadedContent: BookContent = content, progress?: ReadingProgress) {
  vi.mocked(getBook).mockResolvedValue(book);
  vi.mocked(getBookContent).mockResolvedValue(loadedContent);
  vi.mocked(getBookFile).mockResolvedValue(new Blob(["%PDF"]));
  vi.mocked(getReadingProgress).mockResolvedValue(progress);
}

/**
 * Renders the reader and waits for its mount effects. The page observers are registered
 * together with the opening scroll, the scroll listener and the first saved page.
 */
async function renderReader() {
  render(<OriginalReader bookId="cartas" />);
  const pages = await screen.findAllByRole("img", { name: /^Página \d de 5$/ });
  await vi.waitFor(() => expect(FakeIntersectionObserver.instances.size).toBe(pages.length));

  return pages;
}

beforeEach(() => {
  vi.clearAllMocks();
  searchParams = new URLSearchParams();
  FakeIntersectionObserver.instances.clear();
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  vi.mocked(openPdfDocument).mockResolvedValue({
    pdfDocument: pdfDocument as unknown as Awaited<ReturnType<typeof openPdfDocument>>["pdfDocument"],
    close: closeDocument,
  });
  vi.mocked(saveReadingProgress).mockImplementation(async (bookId, position) => ({ ...position, bookId, updatedAt: 0 }));
  vi.mocked(listBookmarks).mockResolvedValue([]);
  vi.mocked(addBookmark).mockImplementation(async (bookId, pageNumber) => ({ bookId, pageNumber, createdAt: 0 }));
  vi.mocked(removeBookmark).mockResolvedValue();
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  // jsdom does not implement modal dialogs.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

describe("OriginalReader", () => {
  test("opens at the page where the reader stopped without overwriting the saved position", async () => {
    bookLoaded(content, { bookId: "cartas", chapterIndex: 1, paragraphIndex: 2, pageNumber: 3, updatedAt: 0 });
    const pages = await renderReader();

    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(pages[2]);
    expect(screen.getByText("p. 3 de 5")).toBeDefined();
    expect(screen.getByText("Página 3")).toBeDefined();
    expect(saveReadingProgress).not.toHaveBeenCalled();
  });

  test("opens the page requested in the URL", async () => {
    searchParams = new URLSearchParams("page=2");
    bookLoaded();
    const pages = await renderReader();

    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(pages[1]);
    expect(saveReadingProgress).toHaveBeenCalledWith("cartas", { chapterIndex: 0, paragraphIndex: 0, pageNumber: 2 });
  });

  test("draws pages near the viewport and releases them when they move away", async () => {
    bookLoaded();
    const pages = await renderReader();
    const canvas = pages[0].querySelector("canvas") as HTMLCanvasElement;
    // jsdom does no layout; give the page the width it would have on screen.
    Object.defineProperty(pages[0], "clientWidth", { value: 600 });

    await act(async () => FakeIntersectionObserver.setNearViewport(pages[0], true));
    await vi.waitFor(() => expect(renderPage).toHaveBeenCalledTimes(1));
    expect((renderPage.mock.calls[0][0] as { canvas: HTMLCanvasElement }).canvas).toBe(canvas);
    expect(canvas.height).toBe(Math.round(800 * window.devicePixelRatio));

    await act(async () => FakeIntersectionObserver.setNearViewport(pages[0], false));

    expect(cancelRender).toHaveBeenCalled();
    expect(canvas.width).toBe(0);
  });

  test("saves the page being read as a position in the reflowed text", async () => {
    bookLoaded();
    const pages = await renderReader();
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(5000);
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    pages.forEach((page, pageIndex) => {
      page.getBoundingClientRect = () => ({ top: -1700 + pageIndex * 900 }) as DOMRect;
    });

    await act(async () => {
      fireEvent.scroll(window);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    expect(screen.getByText("p. 2 de 5")).toBeDefined();
    expect(saveReadingProgress).toHaveBeenLastCalledWith("cartas", {
      chapterIndex: 0,
      paragraphIndex: 0,
      pageNumber: 2,
    });
  });

  test("moves between pages and zooms in and out", async () => {
    bookLoaded();
    const pages = await renderReader();
    const navigation = within(screen.getByRole("navigation", { name: "Páginas" }));

    expect(navigation.getByRole("button", { name: "Página anterior" })).toHaveProperty("disabled", true);
    fireEvent.click(navigation.getByRole("button", { name: "Próxima página" }));
    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(pages[1]);

    fireEvent.click(screen.getByRole("button", { name: "Aumentar zoom" }));
    expect(screen.getByRole("status").textContent).toBe("125%");

    fireEvent.click(screen.getByRole("button", { name: "Diminuir zoom" }));
    fireEvent.click(screen.getByRole("button", { name: "Diminuir zoom" }));
    expect(screen.getByRole("status").textContent).toBe("75%");
    expect(screen.getByRole("button", { name: "Diminuir zoom" })).toHaveProperty("disabled", true);
  });

  test("links to the reflowed text only when the book has it", async () => {
    bookLoaded();
    await renderReader();

    const modes = within(screen.getByRole("navigation", { name: "Modo de leitura" }));
    expect(modes.getByRole("link", { name: "Refluído" }).getAttribute("href")).toBe("/books/cartas/read");
    expect(modes.getByRole("link", { name: "PDF original" }).getAttribute("aria-current")).toBe("page");
  });

  test("offers no reflowed mode nor chapters for a PDF without text, only its bookmarked pages", async () => {
    bookLoaded({ chapters: [] });
    vi.mocked(listBookmarks).mockResolvedValue([{ bookId: "cartas", pageNumber: 2, createdAt: 0 }]);
    await renderReader();

    expect(screen.queryByRole("navigation", { name: "Modo de leitura" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sumário" }));
    const contents = within(screen.getByRole("dialog", { name: "Sumário" }));
    expect(contents.queryByRole("region", { name: "Capítulos" })).toBeNull();
    expect(
      await within(contents.getByRole("region", { name: "Marcadores" })).findByRole("button", {
        name: "Página 2 p. 2",
      }),
    ).toBeDefined();
  });

  test("marks the page being read and unmarks it", async () => {
    bookLoaded();
    await renderReader();
    const bookmarkButton = screen.getByRole("button", { name: "Marcar esta página" });
    expect(bookmarkButton.getAttribute("aria-pressed")).toBe("false");

    await act(async () => fireEvent.click(bookmarkButton));
    expect(addBookmark).toHaveBeenCalledWith("cartas", 1);
    expect(bookmarkButton.getAttribute("aria-pressed")).toBe("true");

    await act(async () => fireEvent.click(bookmarkButton));
    expect(removeBookmark).toHaveBeenCalledWith("cartas", 1);
    expect(bookmarkButton.getAttribute("aria-pressed")).toBe("false");
  });

  test("goes to a bookmarked page chosen in the drawer", async () => {
    bookLoaded();
    vi.mocked(listBookmarks).mockResolvedValue([{ bookId: "cartas", pageNumber: 4, createdAt: 0 }]);
    const pages = await renderReader();

    fireEvent.click(screen.getByRole("button", { name: "Sumário" }));
    const bookmarks = within(screen.getByRole("region", { name: "Marcadores" }));
    fireEvent.click(await bookmarks.findByRole("button", { name: "Carta II p. 4" }));

    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(pages[3]);
    expect(screen.queryByRole("dialog", { name: "Sumário" })).toBeNull();
  });

  test("leaves the page asked for out of the URL once it is open", async () => {
    searchParams = new URLSearchParams("page=2");
    bookLoaded();
    await renderReader();

    expect(router.replace).toHaveBeenCalledWith("/books/cartas/original", { scroll: false });
  });

  test("marks the chapter of the current page and goes to the chapter chosen in the table of contents", async () => {
    bookLoaded(content, { bookId: "cartas", chapterIndex: 1, paragraphIndex: 0, pageNumber: 4, updatedAt: 0 });
    const pages = await renderReader();

    fireEvent.click(screen.getByRole("button", { name: "Sumário" }));
    const contents = within(screen.getByRole("dialog", { name: "Sumário" }));
    expect(contents.getByRole("button", { name: /^Carta II/ }).getAttribute("aria-current")).toBe("true");

    fireEvent.click(contents.getByRole("button", { name: /^Carta I p/ }));

    expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(pages[0]);
    expect(screen.queryByRole("dialog", { name: "Sumário" })).toBeNull();
  });

  test("closes the PDF when the reader closes", async () => {
    bookLoaded();
    const { unmount } = render(<OriginalReader bookId="cartas" />);
    await screen.findAllByRole("img", { name: /^Página/ });

    unmount();

    expect(closeDocument).toHaveBeenCalled();
  });

  test("closes the PDF that finishes opening after the reader closed", async () => {
    bookLoaded();
    let finishOpening: () => void = () => {};
    vi.mocked(openPdfDocument).mockImplementation(async () => {
      await new Promise<void>((resolve) => {
        finishOpening = resolve;
      });
      return {
        pdfDocument: pdfDocument as unknown as Awaited<ReturnType<typeof openPdfDocument>>["pdfDocument"],
        close: closeDocument,
      };
    });
    const { unmount } = render(<OriginalReader bookId="cartas" />);
    await vi.waitFor(() => expect(openPdfDocument).toHaveBeenCalled());

    unmount();
    expect(closeDocument).not.toHaveBeenCalled();
    await act(async () => finishOpening());

    expect(closeDocument).toHaveBeenCalled();
  });

  test("explains when the original PDF cannot be opened", async () => {
    bookLoaded();
    vi.mocked(getBookFile).mockResolvedValue(undefined);
    render(<OriginalReader bookId="cartas" />);

    expect((await screen.findByRole("alert")).textContent).toMatch(/Não foi possível abrir o PDF original/);
  });
});
