"use client";

import { List, X } from "lucide-react";
import { type ReactNode, useId, useRef } from "react";
import { chapterIndexAtPage } from "@/lib/reading/reading-location";
import type { Bookmark } from "@/lib/reading/types";
import type { Chapter } from "@/lib/text-reflow/types";

type ContentsDrawerProps = {
  chapters: Chapter[];
  /** Chapter being read, marked in the list; `null` when the reader is before the first one. */
  currentChapterIndex: number | null;
  onChapterSelect: (chapterIndex: number) => void;
  bookmarks: Bookmark[];
  onBookmarkSelect: (pageNumber: number) => void;
};

const ICON_BUTTON_CLASS_NAME =
  "inline-flex shrink-0 items-center justify-center rounded-sm text-on-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

const SECTION_TITLE_CLASS_NAME = "px-3 pb-2 text-label-sm uppercase tracking-widest text-on-surface-muted";

/**
 * The reader's table of contents and bookmarks, opened from the top bar as a drawer on
 * the side. Books without text have no chapters, only their bookmarked pages.
 */
export function ContentsDrawer({
  chapters,
  currentChapterIndex,
  onChapterSelect,
  bookmarks,
  onBookmarkSelect,
}: ContentsDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const chaptersTitleId = useId();
  const bookmarksTitleId = useId();

  function openDrawer() {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    dialog.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }

  function closeAndThen(navigate: () => void) {
    dialogRef.current?.close();
    navigate();
  }

  return (
    <>
      <button
        type="button"
        aria-label="Sumário"
        aria-haspopup="dialog"
        title="Sumário"
        onClick={openDrawer}
        className={`size-9 ${ICON_BUTTON_CLASS_NAME}`}
      >
        <List aria-hidden className="size-4" strokeWidth={1.5} />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        // A click on the backdrop reaches the dialog itself rather than its content.
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(20rem,100vw)] max-w-none border-l border-outline bg-surface text-on-surface backdrop:bg-on-surface/15"
      >
        <div className="flex h-full flex-col px-6 pt-6">
          <header className="flex items-center justify-between border-b border-outline pb-4">
            <h2 id={titleId} className="font-serif text-headline-sm">
              Sumário
            </h2>
            <button
              type="button"
              aria-label="Fechar sumário"
              onClick={() => dialogRef.current?.close()}
              className={`size-8 ${ICON_BUTTON_CLASS_NAME}`}
            >
              <X aria-hidden className="size-4" strokeWidth={1.5} />
            </button>
          </header>

          <div className="-mx-3 flex-1 space-y-6 overflow-y-auto py-4">
            {chapters.length > 0 && (
              <section aria-labelledby={chaptersTitleId}>
                <h3 id={chaptersTitleId} className={SECTION_TITLE_CLASS_NAME}>
                  Capítulos
                </h3>
                <ol className="space-y-0.5">
                  {chapters.map((chapter, chapterIndex) => (
                    <li key={`${chapter.startPageNumber}-${chapterIndex}`}>
                      <DrawerEntry
                        pageNumber={chapter.startPageNumber}
                        isCurrent={chapterIndex === currentChapterIndex}
                        onSelect={() => closeAndThen(() => onChapterSelect(chapterIndex))}
                      >
                        {chapter.title}
                      </DrawerEntry>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <section aria-labelledby={bookmarksTitleId}>
              <h3 id={bookmarksTitleId} className={SECTION_TITLE_CLASS_NAME}>
                Marcadores
              </h3>
              {bookmarks.length > 0 ? (
                <ul className="space-y-0.5">
                  {bookmarks.map(({ pageNumber }) => (
                    <li key={pageNumber}>
                      <DrawerEntry
                        pageNumber={pageNumber}
                        onSelect={() => closeAndThen(() => onBookmarkSelect(pageNumber))}
                      >
                        {describeBookmarkedPage(chapters, pageNumber)}
                      </DrawerEntry>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-3 text-body-sm text-on-surface-muted text-pretty">
                  Nenhuma página marcada. Use o marcador na barra superior para guardar a página atual.
                </p>
              )}
            </section>
          </div>
        </div>
      </dialog>
    </>
  );
}

type DrawerEntryProps = {
  pageNumber: number;
  isCurrent?: boolean;
  onSelect: () => void;
  children: ReactNode;
};

function DrawerEntry({ pageNumber, isCurrent = false, onSelect, children }: DrawerEntryProps) {
  return (
    <button
      type="button"
      aria-current={isCurrent ? "true" : undefined}
      onClick={onSelect}
      className="flex w-full items-baseline justify-between gap-4 rounded-sm px-3 py-2 text-left text-body-sm text-on-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-[current=true]:bg-surface-subtle aria-[current=true]:font-medium aria-[current=true]:text-on-surface"
    >
      <span className="text-pretty">{children}</span>{" "}
      <span className="shrink-0 font-mono text-mono-sm tabular-nums">p. {pageNumber}</span>
    </button>
  );
}

/** A bookmarked page is shown by the chapter it belongs to, or by its number in books without text. */
function describeBookmarkedPage(chapters: Chapter[], pageNumber: number) {
  const chapterIndex = chapterIndexAtPage(chapters, pageNumber);

  return chapterIndex === null ? `Página ${pageNumber}` : chapters[chapterIndex].title;
}
