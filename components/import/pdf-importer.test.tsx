import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Activity, StrictMode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { addBook } from "@/lib/books/book-repository";
import type { Book } from "@/lib/books/types";
import { PdfProcessingError } from "@/lib/pdf/pdf-processing-error";
import { type ProcessedPdf, processPdf } from "@/lib/pdf/process-pdf";
import { hasStorageRoomFor, requestPersistentStorage } from "@/lib/storage/storage-persistence";
import { PdfImportProvider } from "./pdf-import-provider";
import { PdfImporter } from "./pdf-importer";

vi.mock("@/lib/pdf/process-pdf", () => ({ processPdf: vi.fn() }));
vi.mock("@/lib/books/book-repository", () => ({ addBook: vi.fn() }));
vi.mock("@/lib/storage/storage-persistence", () => ({
  hasStorageRoomFor: vi.fn(),
  requestPersistentStorage: vi.fn(),
}));

const processPdfMock = vi.mocked(processPdf);
const addBookMock = vi.mocked(addBook);

function pdfFile(name: string) {
  return new File(["%PDF-1.7"], name, { type: "application/pdf" });
}

function processedPdf(file: File, chapterCount: number, pageCount = 120): ProcessedPdf {
  return {
    book: { title: file.name, author: null, pageCount, fileName: file.name, fileSize: file.size, coverImage: null },
    content: {
      chapters: Array.from({ length: chapterCount }, (_, index) => ({
        title: `Capítulo ${index + 1}`,
        startPageNumber: index + 1,
        paragraphs: [],
      })),
    },
  };
}

function deferred<Value>() {
  let resolve!: (value: Value) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<Value>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function renderImporter() {
  return render(
    <PdfImportProvider>
      <PdfImporter />
    </PdfImportProvider>,
  );
}

function selectFiles(...files: File[]) {
  fireEvent.change(screen.getByLabelText("Escolher arquivos PDF"), { target: { files } });
}

function importListItem(fileName: string) {
  const fileNameElement = screen.getByText(fileName);
  return within(fileNameElement.closest("li") as HTMLElement);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(hasStorageRoomFor).mockResolvedValue(true);
  vi.mocked(requestPersistentStorage).mockResolvedValue("persisted");
  addBookMock.mockImplementation(async (newBook) => ({ ...newBook, id: `id-${newBook.fileName}`, importedAt: 0 }) as Book);
  processPdfMock.mockImplementation(async (file) => processedPdf(file, 9));
});

describe("PdfImporter", () => {
  test("imports selected files one at a time and reports progress", async () => {
    const firstFile = pdfFile("Cartas.pdf");
    const secondFile = pdfFile("Ensaios.pdf");
    const firstProcessing = deferred<ProcessedPdf>();
    processPdfMock.mockImplementationOnce(async (_file, options) => {
      options?.onProgress?.({ processedPages: 148, totalPages: 218 });
      return firstProcessing.promise;
    });

    renderImporter();
    selectFiles(firstFile, secondFile);

    expect(
      await importListItem("Cartas.pdf").findByText(
        "Extraindo texto e detectando capítulos · Página 148 de 218",
      ),
    ).toBeDefined();
    expect(importListItem("Cartas.pdf").getByText("68%")).toBeDefined();
    expect(importListItem("Ensaios.pdf").getByText("Na fila")).toBeDefined();
    expect(processPdfMock).toHaveBeenCalledTimes(1);

    firstProcessing.resolve(processedPdf(firstFile, 9, 136));

    expect(
      await importListItem("Cartas.pdf").findByText("Pronto · 136 páginas · 9 capítulos"),
    ).toBeDefined();
    expect(
      await importListItem("Ensaios.pdf").findByText("Pronto · 120 páginas · 9 capítulos"),
    ).toBeDefined();
    expect(addBookMock).toHaveBeenCalledWith(
      expect.objectContaining({ fileName: "Cartas.pdf" }),
      firstFile,
      expect.objectContaining({ chapters: expect.any(Array) }),
    );
    expect(screen.getByRole("status").textContent).toBe("2 volumes importados");
    expect(
      importListItem("Cartas.pdf").getByRole("link", { name: "Abrir livro →" }).getAttribute("href"),
    ).toBe("/books/id-Cartas.pdf");
  });

  test("accepts files dropped on the drop zone", async () => {
    renderImporter();

    fireEvent.drop(screen.getByRole("region", { name: "Solte um volume em PDF aqui" }), {
      dataTransfer: { files: [pdfFile("Solto.pdf")], types: ["Files"] },
    });

    expect(await importListItem("Solto.pdf").findByText(/^Pronto/)).toBeDefined();
  });

  test("rejects files that are not PDFs without processing them", () => {
    renderImporter();

    selectFiles(new File(["imagem"], "capa.jpg", { type: "image/jpeg" }));

    expect(importListItem("capa.jpg").getByText("Este arquivo não é um PDF.")).toBeDefined();
    expect(processPdfMock).not.toHaveBeenCalled();
  });

  test("asks before importing a PDF without selectable text", async () => {
    processPdfMock.mockImplementationOnce(async (file) => processedPdf(file, 0, 40));
    renderImporter();

    selectFiles(pdfFile("Manuscrito.pdf"));
    fireEvent.click(await screen.findByRole("button", { name: "Importar PDF original" }));

    expect(
      await importListItem("Manuscrito.pdf").findByText("Pronto · 40 páginas · apenas PDF original"),
    ).toBeDefined();
    expect(addBookMock).toHaveBeenCalledWith(
      expect.objectContaining({ fileName: "Manuscrito.pdf" }),
      expect.any(File),
      { chapters: [] },
    );
  });

  test("discards a PDF without selectable text when the reader declines", async () => {
    processPdfMock.mockImplementationOnce(async (file) => processedPdf(file, 0));
    renderImporter();

    selectFiles(pdfFile("Manuscrito.pdf"));
    fireEvent.click(await screen.findByRole("button", { name: "Descartar" }));

    expect(screen.queryByText("Manuscrito.pdf")).toBeNull();
    expect(addBookMock).not.toHaveBeenCalled();
  });

  test.each([
    [new PdfProcessingError("password-protected"), "Este PDF é protegido por senha."],
    [new PdfProcessingError("invalid-pdf"), "Não foi possível ler este PDF. O arquivo pode estar corrompido."],
    [new Error("inesperado"), "Algo deu errado ao importar este volume."],
  ])("explains processing failures (%s)", async (error, message) => {
    processPdfMock.mockRejectedValueOnce(error);
    renderImporter();

    selectFiles(pdfFile("Livro.pdf"));

    expect(await importListItem("Livro.pdf").findByText(message)).toBeDefined();
  });

  test("does not process a file that does not fit in the browser storage", async () => {
    vi.mocked(hasStorageRoomFor).mockResolvedValueOnce(false);
    renderImporter();

    selectFiles(pdfFile("Enorme.pdf"));

    expect(
      await importListItem("Enorme.pdf").findByText(
        "Não há espaço suficiente no navegador para guardar este volume.",
      ),
    ).toBeDefined();
    expect(processPdfMock).not.toHaveBeenCalled();
  });

  test("reports a storage quota error while saving", async () => {
    addBookMock.mockRejectedValueOnce(new DOMException("Quota exceeded", "QuotaExceededError"));
    renderImporter();

    selectFiles(pdfFile("Livro.pdf"));

    expect(
      await importListItem("Livro.pdf").findByText(
        "Não há espaço suficiente no navegador para guardar este volume.",
      ),
    ).toBeDefined();
  });

  test("removes a failed file from the list", async () => {
    renderImporter();

    selectFiles(new File([""], "vazio.pdf", { type: "application/pdf" }));
    fireEvent.click(screen.getByRole("button", { name: "Remover vazio.pdf da lista" }));

    expect(screen.queryByText("vazio.pdf")).toBeNull();
  });

  test("requests persistent storage once and explains a refusal", async () => {
    vi.mocked(requestPersistentStorage).mockResolvedValue("denied");
    renderImporter();

    selectFiles(pdfFile("Um.pdf"));
    selectFiles(pdfFile("Dois.pdf"));

    expect(await screen.findByText(/não garantiu armazenamento permanente/)).toBeDefined();
    await waitFor(() => expect(addBookMock).toHaveBeenCalledTimes(2));
    expect(requestPersistentStorage).toHaveBeenCalledTimes(1);
  });

  test("keeps importing queued files while the import screen is away", async () => {
    const firstProcessing = deferred<ProcessedPdf>();
    processPdfMock.mockImplementationOnce(() => firstProcessing.promise);
    const { rerender } = render(
      <PdfImportProvider>
        <PdfImporter />
      </PdfImportProvider>,
    );

    selectFiles(pdfFile("Cartas.pdf"), pdfFile("Ensaios.pdf"), pdfFile("Poemas.pdf"));
    await waitFor(() => expect(processPdfMock).toHaveBeenCalledTimes(1));
    rerender(<PdfImportProvider>{null}</PdfImportProvider>);
    firstProcessing.resolve(processedPdf(pdfFile("Cartas.pdf"), 9));

    await waitFor(() => expect(addBookMock).toHaveBeenCalledTimes(3));
    rerender(
      <PdfImportProvider>
        <PdfImporter />
      </PdfImportProvider>,
    );
    expect(screen.getByRole("status").textContent).toBe("3 volumes importados");
  });

  test("finishes the queue once when the import screen is hidden and shown again", async () => {
    const firstProcessing = deferred<ProcessedPdf>();
    processPdfMock.mockImplementationOnce(() => firstProcessing.promise);
    const renderWithActivity = (mode: "visible" | "hidden") => (
      <StrictMode>
        <PdfImportProvider>
          <Activity mode={mode}>
            <PdfImporter />
          </Activity>
        </PdfImportProvider>
      </StrictMode>
    );
    const { rerender } = render(renderWithActivity("visible"));

    selectFiles(pdfFile("Cartas.pdf"), pdfFile("Ensaios.pdf"));
    await waitFor(() => expect(processPdfMock).toHaveBeenCalledTimes(1));
    rerender(renderWithActivity("hidden"));
    rerender(renderWithActivity("visible"));
    firstProcessing.resolve(processedPdf(pdfFile("Cartas.pdf"), 9));

    expect(await importListItem("Ensaios.pdf").findByText(/^Pronto/)).toBeDefined();
    expect(processPdfMock).toHaveBeenCalledTimes(2);
    expect(addBookMock).toHaveBeenCalledTimes(2);
  });

  test("asks the browser to confirm leaving only while imports are unfinished", async () => {
    const processing = deferred<ProcessedPdf>();
    processPdfMock.mockImplementationOnce(() => processing.promise);
    const dispatchBeforeUnload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    renderImporter();

    expect(dispatchBeforeUnload()).toBe(false);
    selectFiles(pdfFile("Cartas.pdf"));
    await waitFor(() => expect(dispatchBeforeUnload()).toBe(true));

    processing.resolve(processedPdf(pdfFile("Cartas.pdf"), 9));
    expect(await importListItem("Cartas.pdf").findByText(/^Pronto/)).toBeDefined();
    expect(dispatchBeforeUnload()).toBe(false);
  });
});
