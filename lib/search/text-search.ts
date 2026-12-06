/** Text made comparable: lower case and without accents, remembering where each character came from. */
export type FoldedText = {
  text: string;
  /** For each character of `text`, its index in the original text. */
  sourceIndexes: number[];
};

/** A run of the original text, from `start` up to, not including, `end`. */
export type TextMatch = {
  start: number;
  end: number;
};

/** A run of an excerpt, matching the query or not. */
export type ExcerptSegment = {
  text: string;
  isMatch: boolean;
};

export type Excerpt = {
  segments: ExcerptSegment[];
  /** Whether text was left out before or after the excerpt. */
  startsInside: boolean;
  endsInside: boolean;
};

const COMBINING_MARKS = /\p{M}/gu;
/** Characters of context kept on each side of the first match of an excerpt. */
const EXCERPT_CONTEXT = 90;

/**
 * Lower case and without accents, so "solidao" finds "Solidão". Characters that fold into
 * several, or into none, keep track of where they came from.
 */
export function foldText(text: string): FoldedText {
  let folded = "";
  const sourceIndexes: number[] = [];

  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    const foldedCharacter =
      character < "\u0080"
        ? character.toLowerCase()
        : character.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase().replace(COMBINING_MARKS, "");

    folded += foldedCharacter;
    for (let offset = 0; offset < foldedCharacter.length; offset++) sourceIndexes.push(index);
  }

  return { text: folded, sourceIndexes };
}

/** The query as it is compared: folded, with its spaces trimmed and collapsed. */
export function foldQuery(query: string): string {
  return foldText(query.trim().replace(/\s+/g, " ")).text;
}

/** Where a folded query occurs in a text, in positions of the original text, without overlaps. */
export function findMatches(foldedText: FoldedText, foldedQuery: string): TextMatch[] {
  const matches: TextMatch[] = [];
  if (!foldedQuery) return matches;

  let foundIndex = foldedText.text.indexOf(foldedQuery);
  while (foundIndex !== -1) {
    const lastIndex = foundIndex + foldedQuery.length - 1;
    matches.push({
      start: foldedText.sourceIndexes[foundIndex],
      end: foldedText.sourceIndexes[lastIndex] + 1,
    });
    foundIndex = foldedText.text.indexOf(foldedQuery, lastIndex + 1);
  }

  return matches;
}

/** Whether the folded query occurs in a text. */
export function includesQuery(text: string, foldedQuery: string): boolean {
  return foldedQuery.length > 0 && foldText(text).text.includes(foldedQuery);
}

/**
 * Part of a text around its first match, cut at spaces, with every match inside it marked.
 * `matches` must be in order and not overlap, as `findMatches` returns them.
 */
export function excerptAround(text: string, matches: TextMatch[]): Excerpt {
  const [firstMatch] = matches;
  const start = Math.min(cutAtSpace(text, firstMatch.start - EXCERPT_CONTEXT, "forward"), firstMatch.start);
  const end = Math.max(cutAtSpace(text, firstMatch.end + EXCERPT_CONTEXT, "backward"), firstMatch.end);
  const segments: ExcerptSegment[] = [];
  let position = start;

  for (const match of matches) {
    const matchStart = Math.max(match.start, start);
    const matchEnd = Math.min(match.end, end);
    if (matchStart >= matchEnd) continue;

    if (matchStart > position) segments.push({ text: text.slice(position, matchStart), isMatch: false });
    segments.push({ text: text.slice(matchStart, matchEnd), isMatch: true });
    position = matchEnd;
  }

  if (end > position) segments.push({ text: text.slice(position, end), isMatch: false });

  return { segments, startsInside: start > 0, endsInside: end < text.length };
}

/** Moves a cut into a text to the nearest space towards the match, so no word is split. */
function cutAtSpace(text: string, index: number, direction: "forward" | "backward"): number {
  if (index <= 0) return 0;
  if (index >= text.length) return text.length;

  if (direction === "forward") {
    const spaceIndex = text.indexOf(" ", index);
    return spaceIndex === -1 ? index : spaceIndex + 1;
  }

  const spaceIndex = text.lastIndexOf(" ", index);
  return spaceIndex === -1 ? index : spaceIndex;
}
