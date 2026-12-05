"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useBookmarks } from "@/components/books/use-bookmarks";
import { useHighlights } from "@/components/books/use-highlights";
import type { Book } from "@/lib/books/types";
import { toChapterBlocks } from "@/lib/reading/chapter-blocks";
import {
  parseChapterIndex,
  parsePageNumber,
  positionForPageStart,
  resolveChapterIndex,
} from "@/lib/reading/reading-location";
import { saveReadingProgress } from "@/lib/reading/reading-progress-repository";
import type { Bookmark, Highlight, ReadingPosition, ReadingProgress } from "@/lib/reading/types";
import type { Chapter } from "@/lib/text-reflow/types";
import { BookmarkButton } from "./bookmark-button";
import { ChapterNavigation } from "./chapter-navigation";
import { ChapterText } from "./chapter-text";
import { ContentsDrawer } from "./contents-drawer";
import { PassageActions } from "./passage-actions";
import { ReaderTopBar } from "./reader-top-bar";
import { ReadingSettingsMenu } from "./reading-settings-menu";
import { useDocumentTheme } from "./use-document-theme";
import { useReadingPosition } from "./use-reading-position";
import { useReadingSettings } from "./use-reading-settings";

type ReflowedReaderProps = {
  book: Book;
  chapters: Chapter[];
  initialProgress: ReadingProgress | undefined;
};

export function ReflowedReader({ book, chapters, initialProgress }: ReflowedReaderProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { bookmarks, toggleBookmark } = useBookmarks(book.id);
  const { highlights, saveHighlight, removeHighlight } = useHighlights(book.id);
  // A page asked for in the URL (`?page=`), such as a bookmark, maybe within a chapter (`?chapter=`), such as a highlight.
  const requestedPage = parsePageNumber(searchParams.get("page"), book.pageCount);
  const requestedPageChapterIndex = parseChapterIndex(searchParams.get("chapter"), chapters.length);
  const requestedPosition =
    requestedPage === null ? null : positionForPageStart(chapters, requestedPage, requestedPageChapterIndex);
  const chapterIndex =
    requestedPosition?.chapterIndex ??
    resolveChapterIndex(searchParams.get("chapter"), initialProgress, chapters.length);
  // A chapter opens where the reader last was only if that was in this chapter; any other opens at the top.
  const [latestPosition, setLatestPosition] = useState<ReadingPosition | undefined>(
    requestedPosition ?? initialProgress,
  );
  const [openedPage, setOpenedPage] = useState(requestedPage);
  // Counts the pages opened while reading, so one in the chapter being read opens it again there.
  const [pageOpenCount, setPageOpenCount] = useState(0);

  if (requestedPage !== openedPage) {
    setOpenedPage(requestedPage);
    if (requestedPosition) {
      setLatestPosition(requestedPosition);
      setPageOpenCount((count) => count + 1);
    }
  }

  useEffect(() => {
    if (requestedPage === null) return;

    const position = positionForPageStart(chapters, requestedPage, requestedPageChapterIndex);
    saveReadingProgress(book.id, position).catch(() => {
      // The reader is already at the page; the next position change saves it again.
    });
    // With the chapter instead of the page in the URL, showing this reader again resumes
    // from wherever the reader went next rather than from the page opened.
    router.replace(`/books/${book.id}/read?chapter=${position.chapterIndex + 1}`, { scroll: false });
  }, [book.id, chapters, requestedPage, requestedPageChapterIndex, router]);

  const resumeParagraphIndex =
    latestPosition?.chapterIndex === chapterIndex ? latestPosition.paragraphIndex : null;

  return (
    <ChapterReader
      key={`${chapterIndex}-${pageOpenCount}`}
      book={book}
      chapters={chapters}
      chapterIndex={chapterIndex}
      resumeParagraphIndex={resumeParagraphIndex}
      onPositionChange={setLatestPosition}
      bookmarks={bookmarks}
      onBookmarkToggle={toggleBookmark}
      highlights={highlights}
      onHighlightSave={saveHighlight}
      onHighlightRemove={removeHighlight}
    />
  );
}

type ChapterReaderProps = {
  book: Book;
  chapters: Chapter[];
  chapterIndex: number;
  resumeParagraphIndex: number | null;
  onPositionChange: (position: ReadingPosition) => void;
  bookmarks: Bookmark[];
  onBookmarkToggle: (pageNumber: number) => void;
  /** Highlights of the whole book. */
  highlights: Highlight[];
  onHighlightSave: (highlight: Highlight, replacedHighlights?: Highlight[]) => void;
  onHighlightRemove: (highlightId: string) => void;
};

function ChapterReader({
  book,
  chapters,
  chapterIndex,
  resumeParagraphIndex,
  onPositionChange,
  bookmarks,
  onBookmarkToggle,
  highlights,
  onHighlightSave,
  onHighlightRemove,
}: ChapterReaderProps) {
  const chapter = chapters[chapterIndex];
  const blocks = useMemo(() => toChapterBlocks(chapter), [chapter]);
  const chapterHighlights = useMemo(
    () => highlights.filter((highlight) => highlight.chapterIndex === chapterIndex),
    [highlights, chapterIndex],
  );
  const { chapterTextRef, currentBlock } = useReadingPosition({
    bookId: book.id,
    chapterIndex,
    blocks,
    resumeParagraphIndex,
    onPositionChange,
  });
  const pageNumber = currentBlock?.pageNumber ?? chapter.startPageNumber;
  const { settings } = useReadingSettings();
  useDocumentTheme(settings.theme);
  const router = useRouter();

  function openChapter(targetChapterIndex: number) {
    if (targetChapterIndex === chapterIndex) {
      window.scrollTo({ top: 0 });
      return;
    }

    router.push(`/books/${book.id}/read?chapter=${targetChapterIndex + 1}`);
  }

  return (
    <>
      <ReaderTopBar
        book={book}
        mode="reflowed"
        hasReflowedText
        location={chapter.title}
        pageNumber={pageNumber}
        controls={
          <>
            <ContentsDrawer
              chapters={chapters}
              currentChapterIndex={chapterIndex}
              onChapterSelect={openChapter}
              bookmarks={bookmarks}
              onBookmarkSelect={(bookmarkedPage) =>
                router.push(`/books/${book.id}/read?page=${bookmarkedPage}`)
              }
            />
            <BookmarkButton
              pageNumber={pageNumber}
              isBookmarked={bookmarks.some((bookmark) => bookmark.pageNumber === pageNumber)}
              onToggle={() => onBookmarkToggle(pageNumber)}
            />
            <ReadingSettingsMenu />
          </>
        }
      />
      <main className="flex-1 px-6 py-16 sm:py-24">
        <ChapterText
          ref={chapterTextRef}
          chapter={chapter}
          chapterNumber={chapterIndex + 1}
          chapterCount={chapters.length}
          blocks={blocks}
          fontSize={settings.fontSize}
          lineHeight={settings.lineHeight}
          columnWidth={settings.columnWidth}
          highlights={chapterHighlights}
        />
      </main>
      <PassageActions
        chapterTextRef={chapterTextRef}
        bookId={book.id}
        chapter={chapter}
        chapterIndex={chapterIndex}
        chapterHighlights={chapterHighlights}
        onHighlightSave={onHighlightSave}
        onHighlightRemove={onHighlightRemove}
      />
      <ChapterNavigation
        bookId={book.id}
        chapters={chapters}
        chapterIndex={chapterIndex}
        pageNumber={pageNumber}
        pageCount={book.pageCount}
      />
    </>
  );
}
