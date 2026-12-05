"use client";

import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";
import type { PageSize } from "./use-pdf-document";

/** Pages this far outside the viewport are rendered ahead of time, or released. */
const RENDER_MARGIN = "150% 0px";

type PdfPageProps = {
  pdfDocument: PDFDocumentProxy;
  pageNumber: number;
  pageCount: number;
  /** Size used before the page itself is loaded, usually the first page's. */
  estimatedSize: PageSize;
  zoom: number;
};

/**
 * One PDF page, drawn on a canvas only while it is near the viewport so long books
 * do not keep hundreds of page images in memory.
 */
export function PdfPage({ pdfDocument, pageNumber, pageCount, estimatedSize, zoom }: PdfPageProps) {
  const pageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [pageSize, setPageSize] = useState(estimatedSize);

  useEffect(() => {
    const pageElement = pageRef.current;
    if (!pageElement) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsNearViewport(entry.isIntersecting),
      { rootMargin: RENDER_MARGIN },
    );
    observer.observe(pageElement);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const pageElement = pageRef.current;
    if (!isNearViewport || !canvas || !pageElement) return;

    let renderTask: RenderTask | null = null;
    let isCurrent = true;

    pdfDocument
      .getPage(pageNumber)
      .then((page) => {
        if (!isCurrent) return;

        const naturalViewport = page.getViewport({ scale: 1 });
        setPageSize({ width: naturalViewport.width, height: naturalViewport.height });

        const cssWidth = pageElement.clientWidth;
        const scale = (cssWidth / naturalViewport.width) * window.devicePixelRatio;
        const viewport = page.getViewport({ scale });
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        renderTask = page.render({ canvas, viewport });

        return renderTask.promise;
      })
      .catch(() => {
        // A cancelled render rejects; the page simply stays blank until rendered again.
      });

    return () => {
      isCurrent = false;
      renderTask?.cancel();
      // Shrinking the canvas frees its pixels while the page is away from the viewport.
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [isNearViewport, pdfDocument, pageNumber, zoom]);

  return (
    <div
      ref={pageRef}
      data-page-number={pageNumber}
      role="img"
      aria-label={`Página ${pageNumber} de ${pageCount}`}
      className="relative mx-auto scroll-mt-20 overflow-hidden rounded-xs border border-outline bg-white"
      style={{
        width: `min(${56 * zoom}rem, ${100 * zoom}%)`,
        aspectRatio: `${pageSize.width} / ${pageSize.height}`,
      }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
}
