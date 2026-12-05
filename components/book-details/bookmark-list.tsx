"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useBookmarks } from "@/components/books/use-bookmarks";
import { IconButton } from "@/components/ui/icon-button";
import { chapterIndexAtPage } from "@/lib/reading/reading-location";
import type { Chapter } from "@/lib/text-reflow/types";

type BookmarkListProps = {
  bookId: string;
  chapters: Chapter[];
};

/** The pages marked while reading; each opens the reflowed text there, or the original pages of a book without text. */
export function BookmarkList({ bookId, chapters }: BookmarkListProps) {
  const { bookmarks, removeBookmark } = useBookmarks(bookId);
  const readingPath = chapters.length > 0 ? "read" : "original";

  return (
    <section aria-labelledby="bookmarks-title" className="space-y-4">
      <h2 id="bookmarks-title" className="text-label-sm uppercase tracking-widest text-on-surface-muted">
        Marcadores
      </h2>
      {bookmarks.length > 0 ? (
        <ul className="divide-y divide-outline border-y border-outline">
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
                <IconButton
                  label={`Remover o marcador da p. ${pageNumber}`}
                  onClick={() => removeBookmark(pageNumber)}
                >
                  <X aria-hidden className="size-4" strokeWidth={1.5} />
                </IconButton>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="max-w-xl border-y border-outline py-4 text-body-md text-on-surface-muted text-pretty">
          Nenhuma página marcada ainda. Durante a leitura, use o marcador na barra superior para
          guardar uma página e voltar a ela depois.
        </p>
      )}
    </section>
  );
}
