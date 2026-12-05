"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { Book } from "@/lib/books/types";
import { toChapterBlocks } from "@/lib/reading/chapter-blocks";
import { resolveChapterIndex } from "@/lib/reading/reading-location";
import type { ReadingPosition, ReadingProgress } from "@/lib/reading/types";
import type { Chapter } from "@/lib/text-reflow/types";
import { ChapterNavigation } from "./chapter-navigation";
import { ChapterText } from "./chapter-text";
import { ContentsDrawer } from "./contents-drawer";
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
  const chapterIndex = resolveChapterIndex(
    searchParams.get("chapter"),
    initialProgress,
    chapters.length,
  );
  // A chapter opens where the reader last was only if that was in this chapter; any other opens at the top.
  const [latestPosition, setLatestPosition] = useState<ReadingPosition | undefined>(initialProgress);
  const resumeParagraphIndex =
    latestPosition?.chapterIndex === chapterIndex ? latestPosition.paragraphIndex : null;

  return (
    <ChapterReader
      key={chapterIndex}
      book={book}
      chapters={chapters}
      chapterIndex={chapterIndex}
      resumeParagraphIndex={resumeParagraphIndex}
      onPositionChange={setLatestPosition}
    />
  );
}

type ChapterReaderProps = {
  book: Book;
  chapters: Chapter[];
  chapterIndex: number;
  resumeParagraphIndex: number | null;
  onPositionChange: (position: ReadingPosition) => void;
};

function ChapterReader({
  book,
  chapters,
  chapterIndex,
  resumeParagraphIndex,
  onPositionChange,
}: ChapterReaderProps) {
  const chapter = chapters[chapterIndex];
  const blocks = useMemo(() => toChapterBlocks(chapter), [chapter]);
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
        />
      </main>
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
