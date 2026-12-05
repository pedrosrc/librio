import { comparePoints, type TextRange } from "@/lib/reading/highlights";
import type { TextPoint } from "@/lib/reading/types";

const PARAGRAPH_SELECTOR = "[data-paragraph-index]";

/**
 * The passage of the chapter text a selection covers, as character offsets in its paragraphs.
 * Ends that fall outside the paragraphs, such as on the chapter title or between paragraphs,
 * are moved to the nearest paragraph. `null` when no text of the chapter is selected.
 */
export function selectionToTextRange(chapterText: HTMLElement, selection: Selection | null): TextRange | null {
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;

  const range = selection.getRangeAt(0);
  if (!chapterText.contains(range.commonAncestorContainer)) return null;

  const paragraphs = [...chapterText.querySelectorAll<HTMLElement>(PARAGRAPH_SELECTOR)];
  const start = startPoint(paragraphs, range.startContainer, range.startOffset);
  const end = endPoint(paragraphs, range.endContainer, range.endOffset);

  return start && end && comparePoints(start, end) < 0 ? { start, end } : null;
}

function startPoint(paragraphs: HTMLElement[], node: Node, offset: number): TextPoint | null {
  for (const paragraph of paragraphs) {
    const position = positionInParagraph(paragraph, node, offset);
    if (position === "inside") return { paragraphIndex: paragraphIndexOf(paragraph), offset: textOffset(paragraph, node, offset) };
    if (position === "before") return { paragraphIndex: paragraphIndexOf(paragraph), offset: 0 };
  }

  return null;
}

function endPoint(paragraphs: HTMLElement[], node: Node, offset: number): TextPoint | null {
  for (const paragraph of [...paragraphs].reverse()) {
    const position = positionInParagraph(paragraph, node, offset);
    if (position === "inside") return { paragraphIndex: paragraphIndexOf(paragraph), offset: textOffset(paragraph, node, offset) };
    if (position === "after") {
      return { paragraphIndex: paragraphIndexOf(paragraph), offset: paragraph.textContent?.length ?? 0 };
    }
  }

  return null;
}

/** Where a selection boundary is relative to a paragraph's text. */
function positionInParagraph(paragraph: HTMLElement, node: Node, offset: number) {
  const paragraphContents = document.createRange();
  paragraphContents.selectNodeContents(paragraph);
  const comparison = paragraphContents.comparePoint(node, offset);

  return comparison < 0 ? "before" : comparison > 0 ? "after" : "inside";
}

function textOffset(paragraph: HTMLElement, node: Node, offset: number) {
  const textBefore = document.createRange();
  textBefore.selectNodeContents(paragraph);
  textBefore.setEnd(node, offset);

  return textBefore.toString().length;
}

function paragraphIndexOf(paragraph: HTMLElement) {
  return Number(paragraph.dataset.paragraphIndex);
}
