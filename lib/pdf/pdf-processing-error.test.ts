// @vitest-environment node
import { describe, expect, test } from "vitest";
import { PdfProcessingError, toPdfProcessingError } from "./pdf-processing-error";
import { openTestPdf } from "./test-pdf";

function namedError(name: string) {
  const error = new Error("PDF.js failure");
  error.name = name;
  return error;
}

describe("toPdfProcessingError", () => {
  test("classifies a real PDF.js error for a file that is not a PDF", async () => {
    const notAPdf = new TextEncoder().encode("isto não é um PDF");
    const parsingError = await openTestPdf(notAPdf).catch((error: unknown) => error);

    expect(toPdfProcessingError(parsingError).failure).toBe("invalid-pdf");
  });

  test("classifies password-protected PDFs", () => {
    expect(toPdfProcessingError(namedError("PasswordException")).failure).toBe(
      "password-protected",
    );
  });

  test("keeps the original error as the cause of unknown failures", () => {
    const originalError = new Error("Out of memory");
    const processingError = toPdfProcessingError(originalError);

    expect(processingError.failure).toBe("unknown");
    expect(processingError.cause).toBe(originalError);
  });

  test("returns processing errors unchanged", () => {
    const processingError = new PdfProcessingError("invalid-pdf");

    expect(toPdfProcessingError(processingError)).toBe(processingError);
  });
});
