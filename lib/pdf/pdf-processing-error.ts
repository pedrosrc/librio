export type PdfProcessingFailure = "invalid-pdf" | "password-protected" | "unknown";

export class PdfProcessingError extends Error {
  constructor(
    readonly failure: PdfProcessingFailure,
    options?: ErrorOptions,
  ) {
    super(`PDF processing failed: ${failure}`, options);
    this.name = "PdfProcessingError";
  }
}

export function toPdfProcessingError(error: unknown): PdfProcessingError {
  if (error instanceof PdfProcessingError) return error;

  const errorName = error instanceof Error ? error.name : "";
  if (errorName === "PasswordException") {
    return new PdfProcessingError("password-protected", { cause: error });
  }
  if (errorName === "InvalidPDFException") {
    return new PdfProcessingError("invalid-pdf", { cause: error });
  }

  return new PdfProcessingError("unknown", { cause: error });
}
