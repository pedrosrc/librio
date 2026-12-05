import { X } from "lucide-react";
import Link from "next/link";
import { IconButton } from "@/components/ui/icon-button";
import { chapterIndexAtPage } from "@/lib/reading/reading-location";
import type { Bookmark } from "@/lib/reading/types";
import type { Chapter } from "@/lib/text-reflow/types";

type BookmarkListProps = {
  bookId: string;
  chapters: Chapter[];
  bookmarks: Bookmark[];
  onRemove: (pageNumber: number) => void;
};

/** The pages marked while reading; each opens the reflowed text there, or the original pages of a book without text. */
export function BookmarkList({ bookId, chapters, bookmarks, onRemove }: BookmarkListProps) {
  const readingPath = chapters.length > 0 ? "read" : "original";

  if (bookmarks.length === 0) {
    return (
      <p className="max-w-xl py-4 text-body-md text-on-surface-muted text-pretty">
        Nenhuma página marcada ainda. Durante a leitura, use o marcador na barra superior para
        guardar uma página e voltar a ela depois.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-outline border-b border-outline">
      {bookmarks.map(({ pageNumber }) => {
        const chapterIndex = chapterIndexAtPage(chapters, pageNumber);

        return (
          <li key={pageNumber} className="flex items-center gap-4">
            <Link
              href={`/books/${bookId}/${readingPath}?page=${pageNumber}`}
              className="group flex min-w-0 flex-1 items-baseline justify-between gap-6 rounded-xs py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="font-serif text-title-md text-on-surface transition-colors duration-150 group-hover:text-primary">
                {chapterIndex === null ? `Página ${pageNumber}` : chapters[chapterIndex].title}
              </span>{" "}
              <span className="shrink-0 font-mono text-mono-sm tabular-nums text-on-surface-muted">
                p. {pageNumber}
              </span>
            </Link>
            <IconButton label={`Remover o marcador da p. ${pageNumber}`} onClick={() => onRemove(pageNumber)}>
              <X aria-hidden className="size-4" strokeWidth={1.5} />
            </IconButton>
          </li>
        );
      })}
    </ul>
  );
}
