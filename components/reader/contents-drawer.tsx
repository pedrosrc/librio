"use client";

import { List, X } from "lucide-react";
import { useId, useRef } from "react";
import type { Chapter } from "@/lib/text-reflow/types";

type ContentsDrawerProps = {
  chapters: Chapter[];
  /** Chapter being read, marked in the list; `null` when the reader is before the first one. */
  currentChapterIndex: number | null;
  onChapterSelect: (chapterIndex: number) => void;
};

const ICON_BUTTON_CLASS_NAME =
  "inline-flex shrink-0 items-center justify-center rounded-sm text-on-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** The reader's table of contents, opened from the top bar as a drawer on the side. */
export function ContentsDrawer({ chapters, currentChapterIndex, onChapterSelect }: ContentsDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  function openDrawer() {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    dialog.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }

  function selectChapter(chapterIndex: number) {
    dialogRef.current?.close();
    onChapterSelect(chapterIndex);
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

          <ol className="-mx-3 flex-1 space-y-0.5 overflow-y-auto py-4">
            {chapters.map((chapter, chapterIndex) => (
              <li key={`${chapter.startPageNumber}-${chapterIndex}`}>
                <button
                  type="button"
                  aria-current={chapterIndex === currentChapterIndex ? "true" : undefined}
                  onClick={() => selectChapter(chapterIndex)}
                  className="flex w-full items-baseline justify-between gap-4 rounded-sm px-3 py-2 text-left text-body-sm text-on-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-[current=true]:bg-surface-subtle aria-[current=true]:font-medium aria-[current=true]:text-on-surface"
                >
                  <span className="text-pretty">{chapter.title}</span>{" "}
                  <span className="shrink-0 font-mono text-mono-sm tabular-nums">
                    p. {chapter.startPageNumber}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </dialog>
    </>
  );
}
