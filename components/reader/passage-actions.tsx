"use client";

import { Eraser, Highlighter } from "lucide-react";
import type { RefObject } from "react";
import { createHighlight, type TextRange } from "@/lib/reading/highlights";
import type { Highlight } from "@/lib/reading/types";
import type { Chapter } from "@/lib/text-reflow/types";
import { PASSAGE_ACTION_CLASS_NAME, PassageToolbar } from "./passage-toolbar";
import { usePassageActions } from "./use-passage-actions";

type PassageActionsProps = {
  chapterTextRef: RefObject<HTMLElement | null>;
  bookId: string;
  chapter: Chapter;
  chapterIndex: number;
  chapterHighlights: Highlight[];
  onHighlightAdd: (highlight: Highlight, replacedHighlights: Highlight[]) => void;
  onHighlightRemove: (highlightId: string) => void;
};

/** The actions on the passage the reader selected or the highlight they activated. */
export function PassageActions({
  chapterTextRef,
  bookId,
  chapter,
  chapterIndex,
  chapterHighlights,
  onHighlightAdd,
  onHighlightRemove,
}: PassageActionsProps) {
  const { passage, closePassage } = usePassageActions(chapterTextRef);

  if (!passage) return null;

  function highlightPassage(range: TextRange) {
    const { highlight, replacedHighlights } = createHighlight({
      bookId,
      chapterIndex,
      paragraphs: chapter.paragraphs,
      range,
      chapterHighlights,
    });
    document.getSelection()?.removeAllRanges();
    closePassage();
    onHighlightAdd(highlight, replacedHighlights);
  }

  function removeHighlight(highlightId: string, mark: HTMLElement) {
    // The mark and this bar go away, so focus stays in the text at the paragraph that held it.
    mark.closest<HTMLElement>("[data-paragraph-index]")?.focus({ preventScroll: true });
    closePassage();
    onHighlightRemove(highlightId);
  }

  return (
    <PassageToolbar anchor={passage.anchor}>
      {passage.kind === "selection" ? (
        <button
          type="button"
          onClick={() => highlightPassage(passage.range)}
          className={PASSAGE_ACTION_CLASS_NAME}
        >
          <Highlighter aria-hidden className="size-3.5" strokeWidth={1.5} />
          Destacar
        </button>
      ) : (
        <button
          type="button"
          // Activating a highlight, also from the keyboard, moves straight to its actions.
          autoFocus
          onClick={() => removeHighlight(passage.highlightId, passage.mark)}
          className={PASSAGE_ACTION_CLASS_NAME}
        >
          <Eraser aria-hidden className="size-3.5" strokeWidth={1.5} />
          Remover destaque
        </button>
      )}
    </PassageToolbar>
  );
}
