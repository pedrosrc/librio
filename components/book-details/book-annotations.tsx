"use client";

import { useState } from "react";
import { useBookmarks } from "@/components/books/use-bookmarks";
import { useHighlights } from "@/components/books/use-highlights";
import { type TabItem, TabList, tabElementIds } from "@/components/ui/tab-list";
import type { Chapter } from "@/lib/text-reflow/types";
import { BookmarkList } from "./bookmark-list";
import { HighlightList } from "./highlight-list";

type BookAnnotationsProps = {
  bookId: string;
  chapters: Chapter[];
};

type AnnotationTab = "highlights" | "bookmarks";

const ANNOTATIONS_ID_PREFIX = "annotations";

/** What the reader kept from the book: the passages they highlighted and the pages they marked. */
export function BookAnnotations({ bookId, chapters }: BookAnnotationsProps) {
  const { highlights, removeHighlight } = useHighlights(bookId);
  const { bookmarks, removeBookmark } = useBookmarks(bookId);
  // A book without text can only have bookmarks.
  const [selectedTab, setSelectedTab] = useState<AnnotationTab>(
    chapters.length > 0 ? "highlights" : "bookmarks",
  );

  const tabs: TabItem<AnnotationTab>[] = [
    { id: "highlights", label: "Destaques", count: highlights.length },
    { id: "bookmarks", label: "Marcadores", count: bookmarks.length },
  ];
  const selectedTabCount = tabs.find(({ id }) => id === selectedTab)?.count ?? 0;
  const panelIds = tabElementIds(ANNOTATIONS_ID_PREFIX, selectedTab);

  return (
    <section aria-labelledby="annotations-title">
      <h2 id="annotations-title" className="sr-only">
        Anotações
      </h2>
      <TabList
        labelledBy="annotations-title"
        idPrefix={ANNOTATIONS_ID_PREFIX}
        tabs={tabs}
        selectedTabId={selectedTab}
        onSelect={setSelectedTab}
      />

      <div
        role="tabpanel"
        id={panelIds.panel}
        aria-labelledby={panelIds.tab}
        // The lists start with links, but an empty one is only text: the panel itself takes focus then.
        tabIndex={selectedTabCount === 0 ? 0 : undefined}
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
