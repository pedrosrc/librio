"use client";

import { useCallback, useEffect, useState } from "react";
import { compareHighlights } from "@/lib/reading/highlights";
import {
  listHighlights,
  removeHighlight,
  saveHighlight as storeHighlight,
} from "@/lib/reading/highlight-repository";
import type { Highlight } from "@/lib/reading/types";

type LoadedHighlights = { bookId: string; highlights: Highlight[] };

/**
 * The highlights of a book, in reading order. They are loaded again whenever the view is shown,
 * since another page may have changed them meanwhile. A change that cannot be stored leaves
 * the highlights as they were, which is what the reader then sees.
 */
export function useHighlights(bookId: string) {
  const [loadedHighlights, setLoadedHighlights] = useState<LoadedHighlights | null>(null);
  const highlights = loadedHighlights?.bookId === bookId ? loadedHighlights.highlights : NO_HIGHLIGHTS;

  useEffect(() => {
    let isCurrent = true;

    listHighlights(bookId).then(
      (storedHighlights) => {
        if (isCurrent) setLoadedHighlights({ bookId, highlights: storedHighlights });
      },
      () => {
        // Without its highlights the book is still readable; the text simply shows none.
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [bookId]);

  const updateHighlights = useCallback(
    (change: (highlights: Highlight[]) => Highlight[]) =>
      setLoadedHighlights((current) => ({
        bookId,
        highlights: change(current?.bookId === bookId ? current.highlights : NO_HIGHLIGHTS),
      })),
    [bookId],
  );

  /** Saves a new highlight, with the ones it replaces, or a changed one, such as its note. */
  const saveHighlight = useCallback(
    async (highlight: Highlight, replacedHighlights: Highlight[] = []) => {
      try {
        await storeHighlight(highlight, replacedHighlights);
      } catch {
        return;
      }

      const replacedIds = new Set([highlight.id, ...replacedHighlights.map(({ id }) => id)]);
      updateHighlights((current) =>
        [...current.filter(({ id }) => !replacedIds.has(id)), highlight].sort(compareHighlights),
      );
    },
    [updateHighlights],
  );

  const removeBookHighlight = useCallback(
    async (highlightId: string) => {
      try {
        await removeHighlight(bookId, highlightId);
      } catch {
        return;
      }

      updateHighlights((current) => current.filter(({ id }) => id !== highlightId));
    },
    [bookId, updateHighlights],
  );

  return { highlights, saveHighlight, removeHighlight: removeBookHighlight };
}

/** Shared so that the empty list keeps its identity between renders. */
const NO_HIGHLIGHTS: Highlight[] = [];
