import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { Book } from "@/lib/books/types";
import { readingPercentage } from "@/lib/reading/reading-location";
import { ReadingSettingsMenu } from "./reading-settings-menu";

type ReaderTopBarProps = {
  book: Book;
  chapterTitle: string;
  pageNumber: number;
};

export function ReaderTopBar({ book, chapterTitle, pageNumber }: ReaderTopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-outline bg-background">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/books/${book.id}`}
            aria-label={`Voltar para ${book.title}`}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-on-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft aria-hidden className="size-4" strokeWidth={1.5} />
          </Link>
          <div className="flex min-w-0 items-baseline gap-2">
            <p className="truncate font-serif text-title-md text-on-surface">{book.title}</p>
            <p className="hidden truncate text-body-sm text-on-surface-muted md:block">
              {chapterTitle}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <p className="font-mono text-mono-sm tabular-nums text-on-surface-muted">
            <span className="sr-only">Lido: </span>
            {readingPercentage(pageNumber, book.pageCount)}%
          </p>
          <ReadingSettingsMenu />
        </div>
      </div>
    </header>
  );
}
