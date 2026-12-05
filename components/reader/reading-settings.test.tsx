import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { getBook, getBookContent } from "@/lib/books/book-repository";
import type { Book, BookContent } from "@/lib/books/types";
import { getReadingProgress, saveReadingProgress } from "@/lib/reading/reading-progress-repository";
import { MemoryStorage } from "@/lib/storage/test-memory-storage";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/books/book-repository", () => ({ getBook: vi.fn(), getBookContent: vi.fn() }));
vi.mock("@/lib/reading/bookmark-repository", () => ({
  listBookmarks: vi.fn(async () => []),
  addBookmark: vi.fn(),
  removeBookmark: vi.fn(),
}));
vi.mock("@/lib/reading/highlight-repository", () => ({
  listHighlights: vi.fn(async () => []),
  saveHighlight: vi.fn(),
  removeHighlight: vi.fn(),
}));
vi.mock("@/lib/reading/reading-progress-repository", () => ({
  getReadingProgress: vi.fn(),
  saveReadingProgress: vi.fn(),
}));

const SETTINGS_KEY = "librio:reading-settings";

const book: Book = {
  id: "cartas",
  title: "Cartas a um Jovem Poeta",
  author: null,
  pageCount: 10,
  fileName: "cartas.pdf",
  fileSize: 1024,
  coverImage: null,
  importedAt: 0,
};

const content: BookContent = {
  chapters: [
    {
      title: "Carta I",
      startPageNumber: 1,
      paragraphs: [{ text: "Você me pergunta se os seus versos são bons.", pageNumber: 1, fontSize: 11 }],
    },
  ],
};

async function renderReader() {
  // The settings store keeps its state in the module, so each test loads a fresh copy.
  vi.resetModules();
  const { Reader } = await import("./reader");
  render(<Reader bookId="cartas" />);
  await screen.findByRole("heading", { level: 1, name: "Carta I" });
  // The opening scroll runs with the other mount effects, including the subscription to
  // the settings store; changing a setting before it would not reach the reader.
  await vi.waitFor(() => expect(window.scrollTo).toHaveBeenCalled());
}

function settingsPanelElement() {
  // The closed popover counts as hidden in jsdom, which also leaves its accessible name empty;
  // it is told apart from the table of contents, the reader's other dialog, by being a popover.
  const panel = screen
    .getAllByRole("dialog", { hidden: true })
    .find((dialog) => dialog.hasAttribute("popover"));
  if (!panel) throw new Error("The reading settings panel is not rendered.");

  return panel;
}

function settingsPanel() {
  return within(settingsPanelElement());
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("localStorage", new MemoryStorage());
  vi.mocked(getBook).mockResolvedValue(book);
  vi.mocked(getBookContent).mockResolvedValue(content);
  vi.mocked(getReadingProgress).mockResolvedValue(undefined);
  vi.mocked(saveReadingProgress).mockImplementation(async (bookId, position) => ({
    ...position,
    bookId,
    updatedAt: 0,
  }));
  window.scrollTo = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("reading settings", () => {
  test("opens with the default settings following the app theme", async () => {
    await renderReader();

    const article = screen.getByRole("article");
    expect(article.style.fontSize).toBe("19px");
    expect(article.style.lineHeight).toBe("1.7");
    expect(article.style.maxWidth).toBe("65ch");
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    const panel = settingsPanelElement();
    expect(screen.getByRole("button", { name: "Configurações de leitura" }).getAttribute("popovertarget")).toBe(
      panel.id,
    );
    expect(document.getElementById(panel.getAttribute("aria-labelledby") ?? "")?.textContent).toBe(
      "Preferências de leitura",
    );
  });

  test("applies and remembers the chosen theme, font size, line spacing and column width", async () => {
    await renderReader();
    const panel = settingsPanel();

    fireEvent.click(panel.getByRole("radio", { hidden: true, name: "Sépia" }));
    fireEvent.click(panel.getByRole("button", { hidden: true, name: "Aumentar fonte" }));
    fireEvent.click(panel.getByRole("button", { hidden: true, name: "Aumentar fonte" }));
    fireEvent.click(panel.getByRole("radio", { hidden: true, name: "2,0" }));
    fireEvent.click(panel.getByRole("radio", { hidden: true, name: "Estreita" }));

    const article = screen.getByRole("article");
    expect(document.documentElement.getAttribute("data-theme")).toBe("sepia");
    expect(article.style.fontSize).toBe("21px");
    expect(article.style.lineHeight).toBe("2");
    expect(article.style.maxWidth).toBe("55ch");
    expect(panel.getByRole("status", { hidden: true }).textContent).toBe("21 px");
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null")).toEqual({
      theme: "sepia",
      fontSize: 21,
      lineHeight: 2,
      columnWidth: "narrow",
    });
  });

  test("opens with the settings saved in an earlier visit and can restore the defaults", async () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ theme: "dark", fontSize: 27, lineHeight: 1.4, columnWidth: "wide" }),
    );
    await renderReader();
    const panel = settingsPanel();

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(panel.getByRole("radio", { hidden: true, name: "Escuro" })).toHaveProperty("checked", true);
    expect(panel.getByRole("button", { hidden: true, name: "Aumentar fonte" })).toHaveProperty("disabled", true);

    fireEvent.click(panel.getByRole("button", { hidden: true, name: "Restaurar padrão" }));

    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    expect(screen.getByRole("article").style.fontSize).toBe("19px");
  });

  test("gives the document back its own theme when the reader closes", async () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: "sepia" }));
    await renderReader();
    expect(document.documentElement.getAttribute("data-theme")).toBe("sepia");

    cleanup();

    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });
});
