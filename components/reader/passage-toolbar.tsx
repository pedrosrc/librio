"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/** Where a passage is on the page, in page coordinates so the bar stays with it while scrolling. */
export type PassageAnchor = {
  top: number;
  bottom: number;
  centerX: number;
  /** Below the passage when there is no room above it, under the sticky top bar. */
  placement: "above" | "below";
};

/** Room needed above a passage for the bar, below the reader's sticky top bar. */
const ROOM_ABOVE = 112;
/** Keeps the bar, centered on the passage, away from the edges of the viewport. */
const EDGE_MARGIN = 96;
const GAP = 8;

export function anchorOf(rect: DOMRect): PassageAnchor {
  const centerX = rect.left + rect.width / 2;

  return {
    top: rect.top + window.scrollY,
    bottom: rect.bottom + window.scrollY,
    centerX:
      Math.min(Math.max(centerX, EDGE_MARGIN), Math.max(window.innerWidth - EDGE_MARGIN, EDGE_MARGIN)) +
      window.scrollX,
    placement: rect.top < ROOM_ABOVE ? "below" : "above",
  };
}

type PassageToolbarProps = {
  anchor: PassageAnchor;
  children: ReactNode;
};

/** A small bar of actions floating over a passage of the text, such as the one selected. */
export function PassageToolbar({ anchor, children }: PassageToolbarProps) {
  return createPortal(
    <div
      role="toolbar"
      aria-label="Ações do trecho"
      // Pressing a button must not clear the selection it acts on.
      onMouseDown={(event) => event.preventDefault()}
      className={`absolute z-30 flex -translate-x-1/2 items-center gap-1 rounded-sm bg-on-surface p-1 text-surface shadow-sm ${
        anchor.placement === "above" ? "-translate-y-full" : ""
      }`}
      style={{
        top: anchor.placement === "above" ? anchor.top - GAP : anchor.bottom + GAP,
        left: anchor.centerX,
      }}
    >
      {children}
    </div>,
    document.body,
  );
}

export const PASSAGE_ACTION_CLASS_NAME =
  "inline-flex items-center gap-1.5 rounded-xs px-2 py-1 text-label-sm transition-colors duration-150 hover:bg-on-surface-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
