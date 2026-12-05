"use client";

import { type RefObject, useCallback, useEffect, useState } from "react";
import type { TextRange } from "@/lib/reading/highlights";
import { anchorOf, type PassageAnchor } from "./passage-toolbar";
import { selectionToTextRange } from "./text-selection";

const HIGHLIGHT_MARK_SELECTOR = "mark[data-highlight-id]";

/** The passage the reader can act on: the text selected, or a highlight they activated. */
export type ActivePassage =
  | { kind: "selection"; range: TextRange; anchor: PassageAnchor }
  | { kind: "highlight"; highlightId: string; anchor: PassageAnchor; mark: HTMLElement };

/**
 * Follows the passage of the chapter text the reader can act on: the text they select, or a
 * highlight they click or activate with Enter. Escape or a press elsewhere lets it go.
 */
export function usePassageActions(chapterTextRef: RefObject<HTMLElement | null>) {
  const [passage, setPassage] = useState<ActivePassage | null>(null);
  const closePassage = useCallback(() => setPassage(null), []);

  useEffect(() => {
    const chapterText = chapterTextRef.current;
    if (!chapterText) return;

    let animationFrame = 0;

    const followSelection = () => {
      animationFrame = 0;
      const selection = document.getSelection();
      const range = selectionToTextRange(chapterText, selection);

      if (range && selection) {
        setPassage({ kind: "selection", range, anchor: anchorOf(selection.getRangeAt(0).getBoundingClientRect()) });
      } else {
        setPassage((current) => (current?.kind === "selection" ? null : current));
      }
    };
    const handleSelectionChange = () => {
      animationFrame ||= requestAnimationFrame(followSelection);
    };

    const activateHighlight = (mark: HTMLElement) =>
      setPassage({
        kind: "highlight",
        highlightId: mark.dataset.highlightId ?? "",
        anchor: anchorOf(mark.getBoundingClientRect()),
        mark,
      });
    const handleClick = (event: MouseEvent) => {
      const mark = (event.target as Element).closest<HTMLElement>(HIGHLIGHT_MARK_SELECTOR);
      // Ending a selection on a highlight is not a click on it.
      if (mark && document.getSelection()?.isCollapsed !== false) activateHighlight(mark);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      const mark = event.target as HTMLElement;
      if (!mark.matches(HIGHLIGHT_MARK_SELECTOR) || (event.key !== "Enter" && event.key !== " ")) return;

      event.preventDefault();
      activateHighlight(mark);
    };

    document.addEventListener("selectionchange", handleSelectionChange);
    chapterText.addEventListener("click", handleClick);
    chapterText.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      chapterText.removeEventListener("click", handleClick);
      chapterText.removeEventListener("keydown", handleKeyDown);
      cancelAnimationFrame(animationFrame);
    };
  }, [chapterTextRef]);

  useEffect(() => {
    if (passage?.kind !== "highlight") return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      setPassage(null);
      passage.mark.focus();
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest('[role="toolbar"]')) setPassage(null);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [passage]);

  return { passage, closePassage };
}
