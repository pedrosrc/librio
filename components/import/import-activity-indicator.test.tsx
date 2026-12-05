import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { addBook } from "@/lib/books/book-repository";
import type { Book } from "@/lib/books/types";
import { type ProcessedPdf, processPdf } from "@/lib/pdf/process-pdf";
import { ImportActivityIndicator } from "./import-activity-indicator";
import { PdfImportProvider } from "./pdf-import-provider";
import { PdfImporter } from "./pdf-importer";

vi.mock("@/lib/books/book-repository", () => ({ addBook: vi.fn() }));
vi.mock("@/lib/pdf/process-pdf", () => ({ processPdf: vi.fn() }));
vi.mock("@/lib/storage/storage-persistence", () => ({
  hasStorageRoomFor: vi.fn(async () => true),
  requestPersistentStorage: vi.fn(async () => "persisted"),
}));

function processedPdf(file: File, chapterCount: number): ProcessedPdf {
  return {
    book: { title: file.name, author: null, pageCount: 10, fileName: file.name, fileSize: file.size, coverImage: null },
    content: {
      chapters: Array.from({ length: chapterCount }, (_, index) => ({
        title: `Capítulo ${index + 1}`,
        startPageNumber: index + 1,
        paragraphs: [],
      })),
    },
  };
}

function renderWithImporter() {
  render(
    <PdfImportProvider>
      <ImportActivityIndicator />
      <PdfImporter />
    </PdfImportProvider>,
  );
}

function selectFiles(...files: File[]) {
  fireEvent.change(screen.getByLabelText("Escolher arquivos PDF"), { target: { files } });
}

function pdfFile(name: string) {
  return new File(["%PDF"], name, { type: "application/pdf" });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(addBook).mockImplementation(
    async (newBook) => ({ ...newBook, id: newBook.fileName, importedAt: 0 }) as Book,
  );
});

describe("ImportActivityIndicator", () => {
  test("stays hidden while nothing is being imported", () => {
    renderWithImporter();

    expect(screen.queryByRole("link", { name: /Importando/ })).toBeNull();
  });

  test("links to the import screen while volumes are being imported", async () => {
    let finishProcessing!: (processed: ProcessedPdf) => void;
    vi.mocked(processPdf).mockImplementation(
      () => new Promise((resolve) => (finishProcessing = resolve)),
    );
    renderWithImporter();

    selectFiles(pdfFile("Um.pdf"), pdfFile("Dois.pdf"));

    const indicator = await screen.findByRole("link", { name: "Importando 2 volumes" });
    expect(indicator.getAttribute("href")).toBe("/import");

    finishProcessing(processedPdf(pdfFile("Um.pdf"), 3));
    expect(await screen.findByRole("link", { name: "Importando 1 volume" })).toBeDefined();
  });

  test("reminds the reader of volumes waiting for confirmation, then disappears", async () => {
    vi.mocked(processPdf).mockImplementation(async (file) => processedPdf(file, 0));
    renderWithImporter();

    selectFiles(pdfFile("Manuscrito.pdf"));

    expect(await screen.findByRole("link", { name: "1 volume aguarda confirmação" })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));

    expect(screen.queryByRole("link", { name: /confirmação/ })).toBeNull();
  });
});
