"use client";

import { Eraser, Highlighter, MessageSquare } from "lucide-react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { createHighlight, type TextRange, withNote } from "@/lib/reading/highlights";
import type { Highlight } from "@/lib/reading/types";
import type { Chapter } from "@/lib/text-reflow/types";
import { NoteDialog } from "./note-dialog";
import { PASSAGE_ACTION_CLASS_NAME, PassageToolbar } from "./passage-toolbar";
import { usePassageActions } from "./use-passage-actions";

type PassageActionsProps = {
  chapterTextRef: RefObject<HTMLElement | null>;
  bookId: string;
  chapter: Chapter;
  chapterIndex: number;
  chapterHighlights: Highlight[];
  onHighlightSave: (highlight: Highlight, replacedHighlights?: Highlight[]) => void;
  onHighlightRemove: (highlightId: string) => void;
};

/** A highlight whose note is being written: a new one is saved only with the note. */
type NoteDraft = { highlight: Highlight; replacedHighlights: Highlight[] };

/** The actions on the passage the reader selected or the highlight they activated. */
export function PassageActions({
  chapterTextRef,
  bookId,
  chapter,
  chapterIndex,
  chapterHighlights,
  onHighlightSave,
  onHighlightRemove,
}: PassageActionsProps) {
  const { passage, closePassage } = usePassageActions(chapterTextRef);
  const [noteDraft, setNoteDraft] = useState<NoteDraft | null>(null);
  // A highlight to focus once it shows in the text, as a new one does only after it is saved.
  const highlightToFocusRef = useRef<string | null>(null);

  useEffect(() => {
    const highlightId = highlightToFocusRef.current;
    if (!highlightId) return;

    const mark = highlightMark(chapterTextRef.current, highlightId);
    if (!mark) return;

    highlightToFocusRef.current = null;
    mark.focus({ preventScroll: true });
  }, [chapterHighlights, chapterTextRef]);

  function highlightSelection(range: TextRange) {
    const created = createHighlight({
      bookId,
      chapterIndex,
      paragraphs: chapter.paragraphs,
      range,
      chapterHighlights,
    });
    document.getSelection()?.removeAllRanges();
    closePassage();

    return created;
  }

  function highlightPassage(range: TextRange) {
    const { highlight, replacedHighlights } = highlightSelection(range);
    onHighlightSave(highlight, replacedHighlights);
  }

  function writeNoteOnPassage(range: TextRange) {
    setNoteDraft(highlightSelection(range));
  }

  function writeNoteOnHighlight(highlightId: string) {
    const highlight = chapterHighlights.find(({ id }) => id === highlightId);
    closePassage();
    if (highlight) setNoteDraft({ highlight, replacedHighlights: [] });
  }

  function removeHighlight(highlightId: string, mark: HTMLElement) {
    // The mark and this bar go away, so focus stays in the text at the paragraph that held it.
    mark.closest<HTMLElement>("[data-paragraph-index]")?.focus({ preventScroll: true });
    closePassage();
    onHighlightRemove(highlightId);
  }

  function saveNote(note: string) {
    if (!noteDraft) return;

    onHighlightSave(withNote(noteDraft.highlight, note), noteDraft.replacedHighlights);
  }

  function closeNote() {
    if (!noteDraft) return;

    // Back in the text at the highlight; a new one shows once saved, so meanwhile where it starts.
    const { id, start } = noteDraft.highlight;
    const chapterText = chapterTextRef.current;
    const mark = highlightMark(chapterText, id);
    if (mark) {
      mark.focus({ preventScroll: true });
    } else {
      chapterText
        ?.querySelector<HTMLElement>(`[data-paragraph-index="${start.paragraphIndex}"]`)
        ?.focus({ preventScroll: true });
      highlightToFocusRef.current = id;
    }
    setNoteDraft(null);
  }

  const activeHighlight =
    passage?.kind === "highlight"
      ? chapterHighlights.find(({ id }) => id === passage.highlightId)
      : undefined;

  return (
    <>
      {passage && (
        <PassageToolbar anchor={passage.anchor}>
          {passage.kind === "selection" ? (
            <>
              <button
                type="button"
                onClick={() => highlightPassage(passage.range)}
                className={PASSAGE_ACTION_CLASS_NAME}
              >
                <Highlighter aria-hidden className="size-3.5" strokeWidth={1.5} />
                Destacar
              </button>
              <button
                type="button"
                onClick={() => writeNoteOnPassage(passage.range)}
                className={PASSAGE_ACTION_CLASS_NAME}
              >
                <MessageSquare aria-hidden className="size-3.5" strokeWidth={1.5} />
                Nota
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                // Activating a highlight, also from the keyboard, moves straight to its actions.
                autoFocus
                onClick={() => writeNoteOnHighlight(passage.highlightId)}
                className={PASSAGE_ACTION_CLASS_NAME}
              >
                <MessageSquare aria-hidden className="size-3.5" strokeWidth={1.5} />
                {activeHighlight?.note ? "Editar nota" : "Nota"}
              </button>
              <button
                type="button"
                onClick={() => removeHighlight(passage.highlightId, passage.mark)}
                className={PASSAGE_ACTION_CLASS_NAME}
              >
                <Eraser aria-hidden className="size-3.5" strokeWidth={1.5} />
                Remover destaque
              </button>
            </>
          )}
        </PassageToolbar>
      )}
      {noteDraft && (
        <NoteDialog
          key={noteDraft.highlight.id}
          highlight={noteDraft.highlight}
          onSave={saveNote}
          onClose={closeNote}
        />
      )}
    </>
  );
}

function highlightMark(chapterText: HTMLElement | null, highlightId: string) {
  return chapterText?.querySelector<HTMLElement>(`[data-highlight-id="${highlightId}"]`) ?? null;
}
