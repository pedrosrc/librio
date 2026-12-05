"use client";

import { useEffect, useState } from "react";
import { listBooks } from "@/lib/books/book-repository";
import type { Book } from "@/lib/books/types";

export type LibraryBooks =
  | { status: "loading" }
  | { status: "ready"; books: Book[] }
  | { status: "failed" };

/** Loads the library, reloading it whenever `revision` changes, without flashing the loading state again. */
export function useLibraryBooks(revision: number): LibraryBooks {
  const [libraryBooks, setLibraryBooks] = useState<LibraryBooks>({ status: "loading" });

  useEffect(() => {
    let isCurrent = true;

    listBooks().then(
      (books) => {
        if (isCurrent) setLibraryBooks({ status: "ready", books });
      },
      () => {
        if (isCurrent) setLibraryBooks({ status: "failed" });
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [revision]);

  return libraryBooks;
}
