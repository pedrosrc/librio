"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { getBook, getBookContent } from "@/lib/books/book-repository";
import type { Book, BookContent } from "@/lib/books/types";
import { getReadingProgress } from "@/lib/reading/reading-progress-repository";
import type { ReadingProgress } from "@/lib/reading/types";

export type BookState =
  | { status: "loading" }
  | {
      status: "ready";
      book: Book;
      content: BookContent;
      progress: ReadingProgress | undefined;
    }
  | { status: "not-found" }
  | { status: "failed" };

/** Loads a book with its content and reading progress from the browser storage. */
export function useBook(bookId: string): BookState {
  const [loadedBook, setLoadedBook] = useState<{ bookId: string; state: BookState } | null>(null);

  // Next.js keeps hidden routes alive in <Activity>. Forgetting the book when hidden makes a
  // returning page reload it, since reading progress may have changed elsewhere meanwhile.
  useLayoutEffect(() => {
    return () => setLoadedBook(null);
  }, []);

  useEffect(() => {
    let isCurrent = true;

    Promise.all([getBook(bookId), getBookContent(bookId), getReadingProgress(bookId)]).then(
      ([book, content, progress]) => {
        if (!isCurrent) return;

        setLoadedBook({
          bookId,
          state: book
            ? { status: "ready", book, content: content ?? { chapters: [] }, progress }
            : { status: "not-found" },
        });
      },
      () => {
        if (isCurrent) setLoadedBook({ bookId, state: { status: "failed" } });
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [bookId]);

  return loadedBook?.bookId === bookId ? loadedBook.state : { status: "loading" };
}
