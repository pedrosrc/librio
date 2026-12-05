import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Chapter } from "@/lib/text-reflow/types";

type ChapterNavigationProps = {
  bookId: string;
  chapters: Chapter[];
  chapterIndex: number;
  pageNumber: number;
  pageCount: number;
};

export function ChapterNavigation({
  bookId,
  chapters,
  chapterIndex,
  pageNumber,
  pageCount,
}: ChapterNavigationProps) {
  const previousChapter = chapters[chapterIndex - 1];
  const nextChapter = chapters[chapterIndex + 1];
  const chapterHref = (targetIndex: number) => `/books/${bookId}/read?chapter=${targetIndex + 1}`;

  return (
    <nav aria-label="Capítulos" className="sticky bottom-0 border-t border-outline bg-background">
      <div className="mx-auto grid max-w-3xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          {previousChapter && (
            <Link
              href={chapterHref(chapterIndex - 1)}
              className="flex min-w-0 items-center gap-2 rounded-sm text-on-surface-muted transition-colors duration-150 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ChevronLeft aria-hidden className="size-4 shrink-0" strokeWidth={1.5} />
              <span className="sr-only">Capítulo anterior: </span>
              <span className="hidden truncate text-body-sm sm:inline">{previousChapter.title}</span>
            </Link>
          )}
        </div>
        <p className="font-mono text-mono-sm tabular-nums text-on-surface-muted">
          p. {pageNumber} de {pageCount}
        </p>
        <div className="flex min-w-0 justify-end">
          {nextChapter && (
            <Link
              href={chapterHref(chapterIndex + 1)}
              className="flex min-w-0 items-center gap-2 rounded-sm text-on-surface-muted transition-colors duration-150 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="sr-only">Próximo capítulo: </span>
              <span className="hidden truncate text-body-sm sm:inline">{nextChapter.title}</span>
              <ChevronRight aria-hidden className="size-4 shrink-0" strokeWidth={1.5} />
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
