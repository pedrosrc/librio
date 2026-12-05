import { describe, expect, test } from "vitest";
import { findPdfFileProblem, MAX_PDF_FILE_SIZE } from "./validate-pdf-file";

function fileOfSize(name: string, size: number, type = "application/pdf") {
  const file = new File([], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("findPdfFileProblem", () => {
  test("accepts a PDF within the size limit", () => {
    expect(findPdfFileProblem(fileOfSize("livro.pdf", 1024))).toBeNull();
  });

  test("accepts a .pdf file whose type the browser did not detect", () => {
    expect(findPdfFileProblem(fileOfSize("Livro.PDF", 1024, ""))).toBeNull();
  });

  test("rejects files that are not PDFs", () => {
    expect(findPdfFileProblem(fileOfSize("capa.jpg", 1024, "image/jpeg"))).toBe("not-pdf");
  });

  test("rejects empty files", () => {
    expect(findPdfFileProblem(fileOfSize("livro.pdf", 0))).toBe("empty-file");
  });

  test("rejects files above 250 MB", () => {
    expect(findPdfFileProblem(fileOfSize("livro.pdf", MAX_PDF_FILE_SIZE))).toBeNull();
    expect(findPdfFileProblem(fileOfSize("livro.pdf", MAX_PDF_FILE_SIZE + 1))).toBe("too-large");
  });
});
