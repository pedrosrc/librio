export const MAX_PDF_FILE_SIZE = 250 * 1024 * 1024;

export type PdfFileProblem = "not-pdf" | "empty-file" | "too-large";

export function findPdfFileProblem(file: File): PdfFileProblem | null {
  const looksLikePdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  if (!looksLikePdf) return "not-pdf";
  if (file.size === 0) return "empty-file";
  if (file.size > MAX_PDF_FILE_SIZE) return "too-large";

  return null;
}
