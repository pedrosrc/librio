"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Book } from "@/lib/books/types";
import {
  chapterIndexAtPage,
  positionForPage,
  resolvePageNumber,
} from "@/lib/reading/reading-location";
import { saveReadingProgress } from "@/lib/reading/reading-progress-repository";
import type { ReadingProgress } from "@/lib/reading/types";
import type { Chapter } from "@/lib/text-reflow/types";
import { ContentsDrawer } from "./contents-drawer";
import { PageNavigation } from "./page-navigation";
import { PdfPage } from "./pdf-page";
import { ReaderMessage } from "./reader-message";
import { ReaderTopBar } from "./reader-top-bar";
import { useItemAtReadingLine } from "./use-item-at-reading-line";
import { type PageSize, usePdfDocument } from "./use-pdf-document";
import { ZoomControls } from "./zoom-controls";

type OriginalPdfReaderProps = {
  book: Book;
  chapters: Chapter[];
  initialProgress: ReadingProgress | undefined;
};

export function OriginalPdfReader({ book, chapters, initialProgress }: OriginalPdfReaderProps) {
  const pdfDocumentState = usePdfDocument(book.id);

  if (pdfDocumentState.status === "loading") {
    return <ReaderMessage role="status">Abrindo o PDF…</ReaderMessage>;
  }

  if (pdfDocumentState.status === "failed") {
    return (
      <ReaderMessage role="alert">
        Não foi possível abrir o PDF original deste livro. Recarregue a página para tentar de novo.
      </ReaderMessage>
    );
  }

  return (
    <PdfPagesReader
      book={book}
      chapters={chapters}
      initialProgress={initialProgress}
      pdfDocument={pdfDocumentState.pdfDocument}
      firstPageSize={pdfDocumentState.firstPageSize}
    />
  );
}

type PdfPagesReaderProps = OriginalPdfReaderProps & {
  pdfDocument: PDFDocumentProxy;
  firstPageSize: PageSize;
};

function PdfPagesReader({
  book,
  chapters,
  initialProgress,
  pdfDocument,
  firstPageSize,
}: PdfPagesReaderProps) {
  const searchParams = useSearchParams();
  const pageCount = pdfDocument.numPages;
  const pagesRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const { itemIndex, scrollToItem } = useItemAtReadingLine({
    containerRef: pagesRef,
    itemSelector: "[data-page-number]",
    itemCount: pageCount,
    initialItemIndex: resolvePageNumber(searchParams.get("page"), initialProgress, pageCount) - 1,
  });
  const pageNumber = itemIndex + 1;
  const pageNumberAtZoom = useRef(pageNumber);

  useEffect(() => {
    pageNumberAtZoom.current = pageNumber;
  }, [pageNumber]);

  // Zooming resizes every page above the current one; keep the reader on the same page.
  useLayoutEffect(() => {
    scrollToItem(pageNumberAtZoom.current - 1);
  }, [zoom, scrollToItem]);

  // Opening on the page already saved keeps the saved position, which may point to a
  // paragraph further down that page than a page alone can tell.
  const lastSavedPageNumber = useRef(initialProgress?.pageNumber);

  useEffect(() => {
    if (pageNumber === lastSavedPageNumber.current) return;

    lastSavedPageNumber.current = pageNumber;
    saveReadingProgress(book.id, positionForPage(chapters, pageNumber)).catch(() => {
      // Losing a progress update must not interrupt reading; the next page change retries.
    });
  }, [book.id, chapters, pageNumber]);

  return (
    <>
      <ReaderTopBar
        book={book}
        mode="original"
        hasReflowedText={chapters.length > 0}
        location={`Página ${pageNumber}`}
        pageNumber={pageNumber}
        controls={
          <>
            {chapters.length > 0 && (
              <ContentsDrawer
                chapters={chapters}
                currentChapterIndex={chapterIndexAtPage(chapters, pageNumber)}
                onChapterSelect={(chapterIndex) =>
                  scrollToItem(chapters[chapterIndex].startPageNumber - 1)
                }
              />
            )}
            <ZoomControls zoom={zoom} onZoomChange={setZoom} />
          </>
        }
      />
      <main className="flex-1 overflow-x-auto bg-surface-subtle px-4 py-10 sm:px-6">
        <div ref={pagesRef} className="flex flex-col gap-6">
          {Array.from({ length: pageCount }, (_, pageIndex) => (
            <PdfPage
              key={pageIndex}
              pdfDocument={pdfDocument}
              pageNumber={pageIndex + 1}
              pageCount={pageCount}
              estimatedSize={firstPageSize}
              zoom={zoom}
            />
          ))}
        </div>
      </main>
      <PageNavigation
        pageNumber={pageNumber}
        pageCount={pageCount}
        onPageChange={(targetPageNumber) => scrollToItem(targetPageNumber - 1)}
      />
    </>
  );
}
