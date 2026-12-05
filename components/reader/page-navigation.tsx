import { ChevronLeft, ChevronRight } from "lucide-react";

type PageNavigationProps = {
  pageNumber: number;
  pageCount: number;
  onPageChange: (pageNumber: number) => void;
};

const PAGE_BUTTON_CLASS_NAME =
  "inline-flex items-center gap-2 rounded-sm px-2 py-1 text-body-sm text-on-surface-muted transition-colors duration-150 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40";

export function PageNavigation({ pageNumber, pageCount, onPageChange }: PageNavigationProps) {
  return (
    <nav aria-label="Páginas" className="sticky bottom-0 border-t border-outline bg-background">
      <div className="mx-auto grid max-w-3xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-3 sm:px-6">
        <div>
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => onPageChange(pageNumber - 1)}
            className={PAGE_BUTTON_CLASS_NAME}
          >
            <ChevronLeft aria-hidden className="size-4" strokeWidth={1.5} />
            <span className="sr-only sm:not-sr-only">Página anterior</span>
          </button>
        </div>
        <p className="font-mono text-mono-sm tabular-nums text-on-surface-muted">
          p. {pageNumber} de {pageCount}
        </p>
        <div className="flex justify-end">
          <button
            type="button"
            disabled={pageNumber >= pageCount}
            onClick={() => onPageChange(pageNumber + 1)}
            className={PAGE_BUTTON_CLASS_NAME}
          >
            <span className="sr-only sm:not-sr-only">Próxima página</span>
            <ChevronRight aria-hidden className="size-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </nav>
  );
}
