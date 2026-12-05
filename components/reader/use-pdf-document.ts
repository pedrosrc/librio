"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useState } from "react";
import { getBookFile } from "@/lib/books/book-repository";

export type PageSize = { width: number; height: number };

export type PdfDocumentState =
  | { status: "loading" }
  | { status: "ready"; pdfDocument: PDFDocumentProxy; firstPageSize: PageSize }
  | { status: "failed" };

/**
 * Opens the stored PDF of a book with PDF.js. The document is closed when the reader
 * unmounts or Next.js hides it, releasing its memory, and opened again when shown.
 */
export function usePdfDocument(bookId: string): PdfDocumentState {
  const [state, setState] = useState<PdfDocumentState>({ status: "loading" });

  useEffect(() => {
    let isCurrent = true;
    let closeDocument: (() => Promise<void>) | null = null;

    async function open() {
      const file = await getBookFile(bookId);
      if (!file) throw new Error("O arquivo do livro não está no navegador.");

      const { openPdfDocument } = await import("@/lib/pdf/open-pdf-document");
      const openedDocument = await openPdfDocument(file);
      if (!isCurrent) {
        void openedDocument.close();
        return;
      }
      closeDocument = openedDocument.close;

      const firstPage = await openedDocument.pdfDocument.getPage(1);
      const { width, height } = firstPage.getViewport({ scale: 1 });
      if (isCurrent) {
        setState({ status: "ready", pdfDocument: openedDocument.pdfDocument, firstPageSize: { width, height } });
      }
    }

    open().catch(() => {
      if (isCurrent) setState({ status: "failed" });
    });

    return () => {
      isCurrent = false;
      setState({ status: "loading" });
      void closeDocument?.();
    };
  }, [bookId]);

  return state;
}
