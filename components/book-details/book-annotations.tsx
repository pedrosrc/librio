"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import { useBookmarks } from "@/components/books/use-bookmarks";
import { useHighlights } from "@/components/books/use-highlights";
import type { Chapter } from "@/lib/text-reflow/types";
import { BookmarkList } from "./bookmark-list";
import { HighlightList } from "./highlight-list";

type BookAnnotationsProps = {
  bookId: string;
  chapters: Chapter[];
};

const ANNOTATION_TABS = [
  { id: "highlights", label: "Destaques" },
  { id: "bookmarks", label: "Marcadores" },
] as const;

type AnnotationTab = (typeof ANNOTATION_TABS)[number]["id"];

/** What the reader kept from the book: the passages they highlighted and the pages they marked. */
export function BookAnnotations({ bookId, chapters }: BookAnnotationsProps) {
  const { highlights, removeHighlight } = useHighlights(bookId);
  const { bookmarks, removeBookmark } = useBookmarks(bookId);
  // A book without text can only have bookmarks.
  const [selectedTab, setSelectedTab] = useState<AnnotationTab>(
    chapters.length > 0 ? "highlights" : "bookmarks",
  );
  const tabRefs = useRef(new Map<AnnotationTab, HTMLButtonElement>());

  const counts: Record<AnnotationTab, number> = {
    highlights: highlights.length,
    bookmarks: bookmarks.length,
  };

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const currentIndex = ANNOTATION_TABS.findIndex(({ id }) => id === selectedTab);
    const nextIndexByKey: Record<string, number> = {
      ArrowRight: (currentIndex + 1) % ANNOTATION_TABS.length,
      ArrowLeft: (currentIndex - 1 + ANNOTATION_TABS.length) % ANNOTATION_TABS.length,
      Home: 0,
      End: ANNOTATION_TABS.length - 1,
    };
    const nextIndex = nextIndexByKey[event.key];
    if (nextIndex === undefined) return;

    event.preventDefault();
    const nextTab = ANNOTATION_TABS[nextIndex].id;
    setSelectedTab(nextTab);
    tabRefs.current.get(nextTab)?.focus();
  }

  return (
    <section aria-labelledby="annotations-title">
      <h2 id="annotations-title" className="sr-only">
        Anotações
      </h2>
      <div role="tablist" aria-labelledby="annotations-title" className="flex gap-8 border-b border-outline">
        {ANNOTATION_TABS.map(({ id, label }) => {
          const isSelected = id === selectedTab;

          return (
            <button
              key={id}
              ref={(tab) => {
                if (tab) tabRefs.current.set(id, tab);
                else tabRefs.current.delete(id);
              }}
              type="button"
              role="tab"
              id={`${id}-tab`}
              aria-selected={isSelected}
              aria-controls={`${id}-panel`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setSelectedTab(id)}
              onKeyDown={handleTabKeyDown}
              className={`-mb-px rounded-xs border-b-2 pb-3 text-label-sm uppercase tracking-widest transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isSelected
                  ? "border-primary text-on-surface"
                  : "border-transparent text-on-surface-muted hover:text-on-surface"
              }`}
            >
              {label} <span className="font-mono tabular-nums">({counts[id]})</span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${selectedTab}-panel`}
        aria-labelledby={`${selectedTab}-tab`}
        // The lists start with links, but an empty one is only text: the panel itself takes focus then.
        tabIndex={counts[selectedTab] === 0 ? 0 : undefined}
        className="rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {selectedTab === "highlights" ? (
          <HighlightList
            bookId={bookId}
            chapters={chapters}
            highlights={highlights}
            onRemove={removeHighlight}
          />
        ) : (
          <BookmarkList
            bookId={bookId}
            chapters={chapters}
            bookmarks={bookmarks}
            onRemove={removeBookmark}
          />
        )}
      </div>
    </section>
  );
}
