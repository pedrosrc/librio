"use client";

import { useCallback, useEffect, useState } from "react";
import { addBookmark, listBookmarks, removeBookmark } from "@/lib/reading/bookmark-repository";
import type { Bookmark } from "@/lib/reading/types";

type LoadedBookmarks = { bookId: string; bookmarks: Bookmark[] };

/**
 * The bookmarks of a book, in page order. They are loaded again whenever the view is shown,
 * since another page may have changed them meanwhile. A change that cannot be stored leaves
 * the list as it was, which is what the reader then sees.
 */
export function useBookmarks(bookId: string) {
  const [loadedBookmarks, setLoadedBookmarks] = useState<LoadedBookmarks | null>(null);
  const bookmarks = loadedBookmarks?.bookId === bookId ? loadedBookmarks.bookmarks : [];

  useEffect(() => {
    let isCurrent = true;

    listBookmarks(bookId).then(
      (storedBookmarks) => {
        if (isCurrent) setLoadedBookmarks({ bookId, bookmarks: storedBookmarks });
      },
      () => {
        // Without its bookmarks the book is still readable; the list simply stays empty.
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [bookId]);

  const updateBookmarks = useCallback(
    (change: (bookmarks: Bookmark[]) => Bookmark[]) =>
      setLoadedBookmarks((current) => ({
        bookId,
        bookmarks: change(current?.bookId === bookId ? current.bookmarks : []),
      })),
    [bookId],
  );

  const removePageBookmark = useCallback(
    async (pageNumber: number) => {
      try {
        await removeBookmark(bookId, pageNumber);
      } catch {
        return;
      }

      updateBookmarks((current) => current.filter((bookmark) => bookmark.pageNumber !== pageNumber));
    },
    [bookId, updateBookmarks],
  );

  const addPageBookmark = useCallback(
    async (pageNumber: number) => {
      let bookmark: Bookmark;
      try {
        bookmark = await addBookmark(bookId, pageNumber);
      } catch {
        return;
      }

      updateBookmarks((current) =>
        [...current, bookmark].sort((first, second) => first.pageNumber - second.pageNumber),
      );
    },
    [bookId, updateBookmarks],
  );

  function toggleBookmark(pageNumber: number) {
    return bookmarks.some((bookmark) => bookmark.pageNumber === pageNumber)
      ? removePageBookmark(pageNumber)
      : addPageBookmark(pageNumber);
  }

  return { bookmarks, toggleBookmark, removeBookmark: removePageBookmark };
}
