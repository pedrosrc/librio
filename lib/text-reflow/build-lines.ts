import { joinDropCap } from "./ambiguous-joins";
import { predominantFontSize, roundFontSize } from "./predominant-font-size";
import type { TextFragment } from "./types";

export type Line = {
  text: string;
  x: number;
  endX: number;
  y: number;
  fontSize: number;
};

type LineInProgress = {
  text: string;
  y: number;
  endX: number;
  fragments: TextFragment[];
};

const SAME_LINE_TOLERANCE = 0.5;
const WORD_GAP_RATIO = 0.2;
const BACKWARD_JUMP_RATIO = 1;
const DROP_CAP_RATIO = 1.5;
const DROP_CAP_SIDE_TOLERANCE = 0.5;
const PAGE_NUMBER_MAX_FONT_RATIO = 1.15;

const PAGE_NUMBER_PATTERN = /^\d{1,4}$/;
const SINGLE_LETTER_PATTERN = /^\p{L}$/u;

export function buildPageLines(fragments: TextFragment[]): Line[] {
  const lines = attachDropCaps(groupFragmentsIntoLines(fragments));

  return removePageNumbers(lines);
}

function groupFragmentsIntoLines(fragments: TextFragment[]): Line[] {
  const linesInProgress: LineInProgress[] = [];

  for (const fragment of fragments) {
    if (fragment.text.length === 0) continue;

    const currentLine = linesInProgress[linesInProgress.length - 1];
    if (!currentLine || !belongsToLine(currentLine, fragment)) {
      linesInProgress.push({
        text: fragment.text,
        y: fragment.y,
        endX: fragment.x + fragment.width,
        fragments: [fragment],
      });
      continue;
    }

    currentLine.text = isDropCapLine(currentLine, fragment)
      ? joinDropCap(currentLine.text, fragment.text)
      : appendFragmentText(currentLine, fragment);
    currentLine.endX = Math.max(currentLine.endX, fragment.x + fragment.width);
    currentLine.fragments.push(fragment);
  }

  return linesInProgress
    .map(finishLine)
    .filter((line) => line.text.length > 0);
}

/**
 * Same-line tolerance uses the smaller font so a large drop cap cannot pull the
 * next line of body text into its own line.
 */
function belongsToLine(line: LineInProgress, fragment: TextFragment) {
  const lineFontSize = predominantFontSize(line.fragments);
  const tolerance =
    Math.min(lineFontSize, fragment.fontSize) * SAME_LINE_TOLERANCE;
  const jumpsBackwards =
    fragment.x < line.endX - fragment.fontSize * BACKWARD_JUMP_RATIO;

  return Math.abs(line.y - fragment.y) <= tolerance && !jumpsBackwards;
}

function isDropCapLine(line: LineInProgress, fragment: TextFragment) {
  const [onlyFragment] = line.fragments;

  return (
    line.fragments.length === 1 &&
    SINGLE_LETTER_PATTERN.test(onlyFragment.text) &&
    onlyFragment.fontSize >= fragment.fontSize * DROP_CAP_RATIO &&
    endsBeforeText(onlyFragment.x + onlyFragment.width, fragment)
  );
}

function appendFragmentText(line: LineInProgress, fragment: TextFragment) {
  const gap = fragment.x - line.endX;
  const needsSpace =
    gap > fragment.fontSize * WORD_GAP_RATIO &&
    !line.text.endsWith(" ") &&
    !fragment.text.startsWith(" ");

  return needsSpace ? `${line.text} ${fragment.text}` : line.text + fragment.text;
}

function finishLine(line: LineInProgress): Line {
  const fontSize = predominantFontSize(line.fragments);
  const bodyFragments = line.fragments.filter(
    (fragment) => roundFontSize(fragment.fontSize) === fontSize,
  );

  return {
    text: line.text.replace(/\s+/g, " ").trim(),
    x: Math.min(...bodyFragments.map((fragment) => fragment.x)),
    endX: line.endX,
    y: line.y,
    fontSize,
  };
}

/** A drop cap set apart as its own line is prefixed to the line that follows it. */
function attachDropCaps(lines: Line[]): Line[] {
  const result: Line[] = [];

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const nextLine = lines[index + 1];

    if (nextLine && isSeparateDropCap(line, nextLine)) {
      result.push({ ...nextLine, text: joinDropCap(line.text, nextLine.text) });
      index++;
    } else {
      result.push(line);
    }
  }

  return result;
}

/**
 * A drop cap sits beside the first lines of its paragraph: its baseline is level
 * with or below the first text line, within its own height, and it ends where the
 * text begins. A large one-letter chapter numeral ("I", "V") sits above the text
 * or overlaps it horizontally, so it is left as a line of its own.
 */
function isSeparateDropCap(line: Line, nextLine: Line) {
  const baselineDrop = nextLine.y - line.y;
  const sitsBesideText =
    baselineDrop >= -nextLine.fontSize * DROP_CAP_SIDE_TOLERANCE &&
    baselineDrop <= line.fontSize;

  return (
    SINGLE_LETTER_PATTERN.test(line.text) &&
    line.fontSize >= nextLine.fontSize * DROP_CAP_RATIO &&
    sitsBesideText &&
    endsBeforeText(line.endX, nextLine)
  );
}

function endsBeforeText(
  dropCapEndX: number,
  text: { x: number; fontSize: number },
) {
  return dropCapEndX <= text.x + text.fontSize * DROP_CAP_SIDE_TOLERANCE;
}

/**
 * Page numbers are digit-only lines at the top or bottom of the page, set no larger
 * than the page's body text. Larger numbers there are chapter numbers and are kept.
 */
function removePageNumbers(lines: Line[]): Line[] {
  if (lines.length === 0) return lines;

  const pageFontSize = predominantFontSize(lines);
  const topY = Math.max(...lines.map((line) => line.y));
  const bottomY = Math.min(...lines.map((line) => line.y));

  return lines.filter((line) => {
    const isPageNumber =
      PAGE_NUMBER_PATTERN.test(line.text) &&
      (line.y === topY || line.y === bottomY) &&
      line.fontSize <= pageFontSize * PAGE_NUMBER_MAX_FONT_RATIO;

    return !isPageNumber;
  });
}
