import type { Paragraph, TextFragment } from "./types";

type Line = {
  text: string;
  x: number;
  y: number;
  endX: number;
  fontSize: number;
};

const SAME_LINE_TOLERANCE = 0.5;
const WORD_GAP_RATIO = 0.2;
const PARAGRAPH_GAP_RATIO = 1.4;
const INDENTATION_RATIO = 1;
const FONT_SIZE_CHANGE_RATIO = 0.15;

const PAGE_NUMBER_PATTERN = /^\d{1,4}$/;
const TERMINAL_PUNCTUATION_PATTERN = /[.!?…:;»"”’)\]]$/;
const STARTS_LOWERCASE_PATTERN = /^\p{Ll}/u;
const HYPHENATED_ENDING_PATTERN = /\p{L}-$/u;

export function buildPageParagraphs(
  fragments: TextFragment[],
  pageNumber: number,
): Paragraph[] {
  const lines = groupFragmentsIntoLines(fragments).filter(
    (line) => !PAGE_NUMBER_PATTERN.test(line.text),
  );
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

function groupFragmentsIntoLines(fragments: TextFragment[]): Line[] {
  const lines: Line[] = [];

  for (const fragment of fragments) {
    if (fragment.text.length === 0) continue;

    const currentLine = lines[lines.length - 1];
    const isSameLine =
      currentLine &&
      Math.abs(currentLine.y - fragment.y) <=
        Math.max(currentLine.fontSize, fragment.fontSize) * SAME_LINE_TOLERANCE;

    if (!isSameLine) {
      lines.push({
        text: fragment.text,
        x: fragment.x,
        y: fragment.y,
        endX: fragment.x + fragment.width,
        fontSize: fragment.fontSize,
      });
      continue;
    }

    const gap = fragment.x - currentLine.endX;
    const needsSpace =
      gap > fragment.fontSize * WORD_GAP_RATIO &&
      !currentLine.text.endsWith(" ") &&
      !fragment.text.startsWith(" ");

    currentLine.text += needsSpace ? ` ${fragment.text}` : fragment.text;
    currentLine.x = Math.min(currentLine.x, fragment.x);
    currentLine.endX = Math.max(currentLine.endX, fragment.x + fragment.width);
    currentLine.fontSize = Math.max(currentLine.fontSize, fragment.fontSize);
  }

  return lines
    .map((line) => ({ ...line, text: normalizeWhitespace(line.text) }))
    .filter((line) => line.text.length > 0);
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
  const changesFontSize =
    Math.abs(line.fontSize - previousLine.fontSize) >
    previousLine.fontSize * FONT_SIZE_CHANGE_RATIO;

  return hasLargeGap || isIndented || changesFontSize;
}

function createParagraph(lines: Line[], pageNumber: number): Paragraph {
  return {
    text: lines.map((line) => line.text).reduce(joinLineTexts),
    pageNumber,
    fontSize: median(lines.map((line) => line.fontSize)),
  };
}

function continuesParagraph(previousParagraph: Paragraph, nextParagraph: Paragraph) {
  const hasSimilarFontSize =
    Math.abs(previousParagraph.fontSize - nextParagraph.fontSize) <=
    previousParagraph.fontSize * FONT_SIZE_CHANGE_RATIO;

  return (
    hasSimilarFontSize &&
    !TERMINAL_PUNCTUATION_PATTERN.test(previousParagraph.text) &&
    STARTS_LOWERCASE_PATTERN.test(nextParagraph.text)
  );
}

function joinLineTexts(previousText: string, nextText: string) {
  if (
    HYPHENATED_ENDING_PATTERN.test(previousText) &&
    STARTS_LOWERCASE_PATTERN.test(nextText)
  ) {
    return previousText.slice(0, -1) + nextText;
  }

  return `${previousText} ${nextText}`;
}

function normalizeWhitespace(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function median(numbers: number[]) {
  if (numbers.length === 0) return 0;

  const sorted = [...numbers].sort((first, second) => first - second);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}
