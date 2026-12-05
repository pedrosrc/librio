import { memo, type Ref } from "react";
import type { ChapterBlock } from "@/lib/reading/chapter-blocks";
import { paragraphSegments } from "@/lib/reading/highlights";
import type { ColumnWidth, LineHeight } from "@/lib/reading/reading-settings";
import type { Highlight } from "@/lib/reading/types";
import type { Chapter } from "@/lib/text-reflow/types";

type ChapterTextProps = {
  ref: Ref<HTMLElement>;
  chapter: Chapter;
  chapterNumber: number;
  chapterCount: number;
  blocks: ChapterBlock[];
  fontSize: number;
  lineHeight: LineHeight;
  columnWidth: ColumnWidth;
  /** Highlights of this chapter, which never overlap one another. */
  highlights: Highlight[];
};

/** Measured in characters of the reading font, so the measure stays the same at any font size. */
const COLUMN_MAX_WIDTHS: Record<ColumnWidth, string> = {
  narrow: "55ch",
  medium: "65ch",
  wide: "80ch",
};

/** Memoized because the reader re-renders on every paragraph change while the text stays the same. */
export const ChapterText = memo(function ChapterText({
  ref,
  chapter,
  chapterNumber,
  chapterCount,
  blocks,
  fontSize,
  lineHeight,
  columnWidth,
  highlights,
}: ChapterTextProps) {
  const firstParagraphIndex = blocks.find((block) => block.kind === "paragraph")?.paragraphIndex;

  return (
    <article
      ref={ref}
      lang="pt-BR"
      className="mx-auto space-y-[1.2em] font-serif"
      style={{ fontSize, lineHeight, maxWidth: COLUMN_MAX_WIDTHS[columnWidth] }}
    >
      <header className="space-y-2 border-b border-outline pb-6">
        <p className="font-mono text-mono-sm uppercase tracking-widest text-on-surface-muted">
          Capítulo {chapterNumber} de {chapterCount}
        </p>
        <h1 className="font-serif text-headline-lg-mobile text-balance md:text-headline-lg">
          {chapter.title}
        </h1>
      </header>

      {/* Out of the tab order; the reader focuses a block to keep focus where a removed highlight was. */}
      {blocks.map((block) =>
        block.kind === "heading" ? (
          <h2
            key={block.paragraphIndex}
            data-paragraph-index={block.paragraphIndex}
            tabIndex={-1}
            className="scroll-mt-24 pt-4 font-serif outline-none text-headline-sm text-balance"
          >
            <HighlightedText block={block} highlights={highlights} />
          </h2>
        ) : (
          <p
            key={block.paragraphIndex}
            data-paragraph-index={block.paragraphIndex}
            tabIndex={-1}
            className={`scroll-mt-24 text-pretty outline-none hyphens-auto ${
              block.paragraphIndex === firstParagraphIndex
                ? "first-letter:float-left first-letter:pt-1 first-letter:pr-3 first-letter:font-serif first-letter:text-display-lg first-letter:leading-none first-letter:text-primary"
                : ""
            }`}
          >
            <HighlightedText block={block} highlights={highlights} />
          </p>
        ),
      )}
    </article>
  );
});

/**
 * A block's text with its highlighted runs marked; each mark can be activated to act on its
 * highlight. A dotted underline tells the highlights that have a note.
 */
function HighlightedText({ block, highlights }: { block: ChapterBlock; highlights: Highlight[] }) {
  return paragraphSegments(block.text, block.paragraphIndex, highlights).map((segment, segmentIndex) =>
    segment.highlightId ? (
      <mark
        key={segmentIndex}
        data-highlight-id={segment.highlightId}
        tabIndex={0}
        className={`cursor-pointer rounded-xs bg-highlight-amber text-on-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          highlights.find(({ id }) => id === segment.highlightId)?.note
            ? "underline decoration-on-highlight/60 decoration-dotted decoration-1 underline-offset-4"
            : ""
        }`}
      >
        {segment.text}
      </mark>
    ) : (
      segment.text
    ),
  );
}
