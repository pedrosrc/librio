import { AlignLeft, ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Book } from "@/lib/books/types";
import { readingPercentage } from "@/lib/reading/reading-location";

export type ReadingMode = "reflowed" | "original";

type ReaderTopBarProps = {
  book: Book;
  mode: ReadingMode;
  /** Whether the book has text to read reflowed; scanned PDFs only have their pages. */
  hasReflowedText: boolean;
  location: string;
  pageNumber: number;
  /** Controls of the current mode, such as reading settings or zoom. */
  controls: ReactNode;
};

export function ReaderTopBar({
  book,
  mode,
  hasReflowedText,
  location,
  pageNumber,
  controls,
}: ReaderTopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-outline bg-background">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link
            href={`/books/${book.id}`}
            aria-label={`Voltar para ${book.title}`}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-on-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft aria-hidden className="size-4" strokeWidth={1.5} />
          </Link>
          <div className="flex min-w-0 items-baseline gap-2">
            <p className="truncate font-serif text-title-md text-on-surface">{book.title}</p>
            <p className="hidden truncate text-body-sm text-on-surface-muted lg:block">{location}</p>
          </div>
        </div>

        {hasReflowedText && <ReadingModeSwitch bookId={book.id} mode={mode} />}

        <div className="flex flex-1 shrink-0 items-center justify-end gap-3">
          <p className="font-mono text-mono-sm tabular-nums text-on-surface-muted">
            <span className="sr-only">Lido: </span>
            {readingPercentage(pageNumber, book.pageCount)}%
          </p>
          {controls}
        </div>
      </div>
    </header>
  );
}

const READING_MODES = [
  { mode: "reflowed", label: "Refluído", path: "read", Icon: AlignLeft },
  { mode: "original", label: "PDF original", path: "original", Icon: FileText },
] as const;

/** Links between the two reading modes; each resumes from the saved reading progress. */
function ReadingModeSwitch({ bookId, mode }: { bookId: string; mode: ReadingMode }) {
  return (
    <nav
      aria-label="Modo de leitura"
      className="flex shrink-0 items-center gap-1 rounded-sm border border-outline bg-surface-subtle p-0.5"
    >
      {READING_MODES.map(({ mode: linkMode, label, path, Icon }) => (
        <Link
          key={linkMode}
          href={`/books/${bookId}/${path}`}
          aria-current={linkMode === mode ? "page" : undefined}
          aria-label={label}
          className="inline-flex items-center gap-1.5 rounded-xs px-2.5 py-1 text-label-lg text-on-surface-muted transition-colors duration-150 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-[current=page]:bg-surface aria-[current=page]:text-on-surface"
        >
          <Icon aria-hidden className="size-3.5 text-primary" strokeWidth={1.5} />
          <span className="hidden md:inline">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
