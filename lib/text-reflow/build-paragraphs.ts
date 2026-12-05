import type { Line } from "./build-lines";
import { joinLineTexts } from "./ambiguous-joins";
import type { Paragraph } from "./types";

const PARAGRAPH_GAP_RATIO = 1.4;
const INDENTATION_RATIO = 1;
const FONT_SIZE_CHANGE_RATIO = 0.15;

const TERMINAL_PUNCTUATION_PATTERN = /[.!?…:;»"”’)\]]$/;
const CONTINUATION_START_PATTERN = /^(\p{Ll}|-\p{L})/u;

export function buildPageParagraphs(
  lines: Line[],
  pageNumber: number,
): Paragraph[] {
  if (lines.length === 0) return [];

  const typicalLineGap = median(
    lines
      .slice(1)
      .map((line, index) => lines[index].y - line.y)
      .filter((gap) => gap > 0),
  );

  const paragraphs: Paragraph[] = [];
  let currentLines: Line[] = [lines[0]];

  for (const line of lines.slice(1)) {
    const previousLine = currentLines[currentLines.length - 1];

    if (startsNewParagraph(previousLine, line, typicalLineGap)) {
      paragraphs.push(createParagraph(currentLines, pageNumber));
      currentLines = [line];
    } else {
      currentLines.push(line);
    }
  }
  paragraphs.push(createParagraph(currentLines, pageNumber));

  return paragraphs;
}

export function mergeParagraphsAcrossPages(
  pages: Paragraph[][],
): Paragraph[] {
  const merged: Paragraph[] = [];

  for (const pageParagraphs of pages) {
    const [firstParagraph, ...remainingParagraphs] = pageParagraphs;
    if (!firstParagraph) continue;

    const previousParagraph = merged[merged.length - 1];
    if (previousParagraph && continuesParagraph(previousParagraph, firstParagraph)) {
      merged[merged.length - 1] = {
        ...previousParagraph,
        text: joinLineTexts(previousParagraph.text, firstParagraph.text),
      };
    } else {
      merged.push(firstParagraph);
    }

    merged.push(...remainingParagraphs);
  }

  return merged;
}

function startsNewParagraph(
  previousLine: Line,
  line: Line,
  typicalLineGap: number,
) {
  const verticalGap = previousLine.y - line.y;
  const hasLargeGap =
    typicalLineGap > 0 && verticalGap > typicalLineGap * PARAGRAPH_GAP_RATIO;
  const isIndented =
    line.x - previousLine.x > line.fontSize * INDENTATION_RATIO;

  return hasLargeGap || isIndented || differsInFontSize(previousLine, line);
}

function createParagraph(lines: Line[], pageNumber: number): Paragraph {
  return {
    text: lines.map((line) => line.text).reduce(joinLineTexts),
    pageNumber,
    fontSize: median(lines.map((line) => line.fontSize)),
  };
}

function continuesParagraph(previousParagraph: Paragraph, nextParagraph: Paragraph) {
  return (
    !differsInFontSize(previousParagraph, nextParagraph) &&
    !TERMINAL_PUNCTUATION_PATTERN.test(previousParagraph.text) &&
    CONTINUATION_START_PATTERN.test(nextParagraph.text)
  );
}

function differsInFontSize(
  previous: { fontSize: number },
  next: { fontSize: number },
) {
  return (
    Math.abs(next.fontSize - previous.fontSize) >
    previous.fontSize * FONT_SIZE_CHANGE_RATIO
  );
}

function median(numbers: number[]) {
  if (numbers.length === 0) return 0;

  const sorted = [...numbers].sort((first, second) => first - second);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}
