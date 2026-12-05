import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { PdfImportProvider } from "@/components/import/pdf-import-provider";
import { PdfImporter } from "@/components/import/pdf-importer";
import { addBook, listBooks } from "@/lib/books/book-repository";
import type { Book } from "@/lib/books/types";
import { processPdf } from "@/lib/pdf/process-pdf";
import { LibraryBooks } from "./library-books";

vi.mock("@/lib/books/book-repository", () => ({ addBook: vi.fn(), listBooks: vi.fn() }));
vi.mock("@/lib/pdf/process-pdf", () => ({ processPdf: vi.fn() }));
vi.mock("@/lib/storage/storage-persistence", () => ({
  hasStorageRoomFor: vi.fn(async () => true),
  requestPersistentStorage: vi.fn(async () => "persisted"),
}));

const listBooksMock = vi.mocked(listBooks);

function createBook(overrides: Partial<Book> = {}): Book {
  return {
    id: "cartas",
    title: "Cartas a um Jovem Poeta",
    author: "Rainer Maria Rilke",
    pageCount: 148,
    fileName: "cartas.pdf",
    fileSize: 1024,
    coverImage: null,
    importedAt: 0,
    ...overrides,
  };
}

function renderLibrary() {
  return render(
    <PdfImportProvider>
      <LibraryBooks />
    </PdfImportProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("LibraryBooks", () => {
  test("lists the books of the library with a link to each one", async () => {
    listBooksMock.mockResolvedValue([
      createBook(),
      createBook({ id: "ensaio", title: "Ensaio sobre a Cegueira", author: null, pageCount: 1 }),
    ]);
    renderLibrary();

    expect(screen.getByRole("status").textContent).toBe("Abrindo a biblioteca…");

    const list = within(await screen.findByRole("list"));
    const links = list.getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/books/cartas", "/books/ensaio"]);
    expect(list.getByRole("heading", { name: "Cartas a um Jovem Poeta" })).toBeDefined();
    expect(list.getByText("Rainer Maria Rilke", { selector: "p.truncate" })).toBeDefined();
    expect(list.getByText("148 páginas")).toBeDefined();
    expect(list.getByText("1 página")).toBeDefined();
    expect(screen.getByText("2 volumes")).toBeDefined();
  });

  test("invites the reader to import a book when the library is empty", async () => {
    listBooksMock.mockResolvedValue([]);
    renderLibrary();

    expect(await screen.findByRole("heading", { name: "Sua estante ainda está vazia" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Importar PDF" }).getAttribute("href")).toBe("/import");
  });

  test("explains when the library cannot be opened", async () => {
    listBooksMock.mockRejectedValue(new Error("IndexedDB indisponível"));
    renderLibrary();

    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Não foi possível abrir a biblioteca/,
    );
  });

  test("shows a book as soon as its import finishes", async () => {
    const book = createBook();
    listBooksMock.mockResolvedValueOnce([]).mockResolvedValue([book]);
    vi.mocked(processPdf).mockImplementation(async (file) => ({
      book: { ...book, fileName: file.name },
      content: { chapters: [{ title: "Carta I", startPageNumber: 1, paragraphs: [] }] },
    }));
    vi.mocked(addBook).mockResolvedValue(book);
    render(
      <PdfImportProvider>
        <PdfImporter />
        <LibraryBooks />
      </PdfImportProvider>,
    );
    await screen.findByRole("heading", { name: "Sua estante ainda está vazia" });

    fireEvent.change(screen.getByLabelText("Escolher arquivos PDF"), {
      target: { files: [new File(["%PDF"], "cartas.pdf", { type: "application/pdf" })] },
    });

    expect(await screen.findByRole("heading", { name: "Cartas a um Jovem Poeta" })).toBeDefined();
    expect(listBooksMock).toHaveBeenCalledTimes(2);
  });
});
