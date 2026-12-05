"use client";

import { createContext, type ReactNode, use } from "react";
import { usePdfImportQueue } from "./use-pdf-import-queue";

type PdfImport = ReturnType<typeof usePdfImportQueue>;

const PdfImportContext = createContext<PdfImport | null>(null);

/** Keeps the import queue above the routes, so imports continue while the reader browses elsewhere. */
export function PdfImportProvider({ children }: { children: ReactNode }) {
  const pdfImport = usePdfImportQueue();

  return <PdfImportContext value={pdfImport}>{children}</PdfImportContext>;
}

export function usePdfImport() {
  const pdfImport = use(PdfImportContext);
  if (!pdfImport) throw new Error("usePdfImport must be used within PdfImportProvider");

  return pdfImport;
}
