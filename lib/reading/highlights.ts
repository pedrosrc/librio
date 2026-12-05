import type { Paragraph } from "@/lib/text-reflow/types";
import type { Highlight, TextPoint } from "./types";

/** A passage of a chapter, from `start` up to, not including, `end`. */
export type TextRange = {
  start: TextPoint;
  end: TextPoint;
};

/** A run of a paragraph's text, highlighted by one highlight or by none. */
export type TextSegment = {
  text: string;
  highlightId: string | null;
};

export function comparePoints(first: TextPoint, second: TextPoint): number {
  return first.paragraphIndex - second.paragraphIndex || first.offset - second.offset;
}

/** Highlights of a book in reading order. */
export function compareHighlights(first: Highlight, second: Highlight): number {
  return first.chapterIndex - second.chapterIndex || comparePoints(first.start, second.start);
}

/**
 * Highlights a passage of a chapter. Highlights never overlap: the ones the passage touches
 * are joined into the new highlight, which replaces them and keeps their notes, in reading order.
 */
export function createHighlight({
  bookId,
  chapterIndex,
  paragraphs,
  range,
  chapterHighlights,
}: {
  bookId: string;
  chapterIndex: number;
  paragraphs: Paragraph[];
  range: TextRange;
  chapterHighlights: Highlight[];
}): { highlight: Highlight; replacedHighlights: Highlight[] } {
  const replacedHighlights = chapterHighlights.filter((highlight) => overlaps(range, highlight));
  const { start, end } = replacedHighlights.reduce<TextRange>(
    (merged, highlight) => ({
      start: comparePoints(highlight.start, merged.start) < 0 ? highlight.start : merged.start,
      end: comparePoints(highlight.end, merged.end) > 0 ? highlight.end : merged.end,
    }),
    range,
  );

  const highlight: Highlight = {
    bookId,
    id: crypto.randomUUID(),
    chapterIndex,
    start,
    end,
    text: passageText(paragraphs, { start, end }),
    pageNumber: paragraphs[start.paragraphIndex].pageNumber,
    createdAt: Date.now(),
  };
  const joinedNotes = [...replacedHighlights]
    .sort(compareHighlights)
    .flatMap(({ note }) => (note ? [note] : []))
    .join(NOTE_SEPARATOR);

  return { highlight: withNote(highlight, joinedNotes), replacedHighlights };
}

/** The highlight with the note given, or with none when it is blank. */
export function withNote(highlight: Highlight, note: string): Highlight {
  const changedHighlight: Highlight = { ...highlight, note: note.trim() };
  if (!changedHighlight.note) delete changedHighlight.note;

  return changedHighlight;
}

/** Between the notes of highlights joined into one. */
const NOTE_SEPARATOR = "\n\n";

/** The text of a passage, one line per paragraph it spans. */
export function passageText(paragraphs: Paragraph[], { start, end }: TextRange): string {
  const lines: string[] = [];

  for (let paragraphIndex = start.paragraphIndex; paragraphIndex <= end.paragraphIndex; paragraphIndex++) {
    const text = paragraphs[paragraphIndex]?.text ?? "";
    const from = paragraphIndex === start.paragraphIndex ? start.offset : 0;
    const to = paragraphIndex === end.paragraphIndex ? end.offset : text.length;
    const line = text.slice(from, to).trim();

    if (line) lines.push(line);
  }

  return lines.join("\n");
}

/** Splits a paragraph's text into the runs its highlights cover and the runs between them. */
export function paragraphSegments(
  text: string,
  paragraphIndex: number,
  chapterHighlights: Highlight[],
): TextSegment[] {
  const coveredRuns = chapterHighlights
    .filter(
      (highlight) =>
        highlight.start.paragraphIndex <= paragraphIndex &&
        highlight.end.paragraphIndex >= paragraphIndex,
    )
    .map((highlight) => ({
      from: highlight.start.paragraphIndex === paragraphIndex ? highlight.start.offset : 0,
      to: highlight.end.paragraphIndex === paragraphIndex ? highlight.end.offset : text.length,
      highlightId: highlight.id,
    }))
    .filter((run) => run.from < run.to)
    .sort((first, second) => first.from - second.from);

  const segments: TextSegment[] = [];
  let position = 0;

  for (const { from, to, highlightId } of coveredRuns) {
    if (from > position) segments.push({ text: text.slice(position, from), highlightId: null });
    segments.push({ text: text.slice(from, to), highlightId });
    position = to;
  }

  if (position < text.length) segments.push({ text: text.slice(position), highlightId: null });

  return segments;
}

/** Whether two passages share at least one character. */
function overlaps(first: TextRange, second: TextRange) {
  return comparePoints(first.start, second.end) < 0 && comparePoints(second.start, first.end) < 0;
}
