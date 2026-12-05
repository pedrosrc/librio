"use client";

import { useEffect, useState } from "react";
import { getBook, getBookContent } from "@/lib/books/book-repository";
import type { Book, BookContent } from "@/lib/books/types";

export type BookDetailsState =
  | { status: "loading" }
  | { status: "ready"; book: Book; content: BookContent }
  | { status: "not-found" }
  | { status: "failed" };

export function useBookDetails(bookId: string): BookDetailsState {
  const [loadedDetails, setLoadedDetails] = useState<{
    bookId: string;
    details: BookDetailsState;
  } | null>(null);

  useEffect(() => {
    let isCurrent = true;

    Promise.all([getBook(bookId), getBookContent(bookId)]).then(
      ([book, content]) => {
        if (!isCurrent) return;

        setLoadedDetails({
          bookId,
          details: book
            ? { status: "ready", book, content: content ?? { chapters: [] } }
            : { status: "not-found" },
        });
      },
      () => {
        if (isCurrent) setLoadedDetails({ bookId, details: { status: "failed" } });
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [bookId]);

  return loadedDetails?.bookId === bookId ? loadedDetails.details : { status: "loading" };
}
