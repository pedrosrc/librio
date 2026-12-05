import type { Paragraph } from "./types";

/**
 * Some joins cannot be decided from a single line, so they are marked with
 * private-use characters and resolved by {@link resolveAmbiguousJoins} once the
 * whole book is known, using the book's own vocabulary as a dictionary.
 */
const HYPHEN_BREAK = "";
const DROP_CAP_BREAK = "";

const HYPHENATED_ENDING_PATTERN = /\p{L}-$/u;
const REPEATED_HYPHEN_START_PATTERN = /^-\p{L}/u;
const STARTS_LOWERCASE_PATTERN = /^\p{Ll}/u;
const AMBIGUOUS_TOKEN_PATTERN = new RegExp(
  `\\S*[${HYPHEN_BREAK}${DROP_CAP_BREAK}]\\S*`,
  "gu",
);
const ANY_BREAK_PATTERN = new RegExp(`[${HYPHEN_BREAK}${DROP_CAP_BREAK}]`, "u");
const EDGE_PUNCTUATION_PATTERN = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
const LEADING_LETTERS_PATTERN = /^\p{L}+/u;
const ENDS_WITH_ACCENTED_VOWEL_PATTERN = /[áéíóúâêô]$/u;

/** Pronouns attached by hyphen that are not common word endings: "disse-lhe", "dir-lhe-ei". */
const ALWAYS_ENCLITIC = new Set(["lhe", "lhes"]);
/** Pronouns attached after an accented verb form: "fazê-lo", "comprá-la", "pô-los". */
const ENCLITIC_AFTER_ACCENT = new Set(["lo", "la", "los", "las"]);

type WordCounts = Map<string, number>;

/**
 * Joins two consecutive lines of a paragraph. A hyphen at the end of a line may
 * split a word ("medi-tação") or be a real hyphen ("disse-lhe").
 */
export function joinLineTexts(previousText: string, nextText: string) {
  if (!HYPHENATED_ENDING_PATTERN.test(previousText)) {
    return `${previousText} ${nextText}`;
  }

  if (REPEATED_HYPHEN_START_PATTERN.test(nextText)) {
    return previousText + nextText.slice(1);
  }

  if (STARTS_LOWERCASE_PATTERN.test(nextText)) {
    return previousText.slice(0, -1) + HYPHEN_BREAK + nextText;
  }

  return `${previousText} ${nextText}`;
}

/**
 * Joins a drop cap with the text after it. The cap may start a word ("E" + "ra")
 * or be a word of its own ("A" + "casa").
 */
export function joinDropCap(dropCap: string, text: string) {
  return dropCap + DROP_CAP_BREAK + text.trimStart();
}

export function resolveAmbiguousJoins(paragraphs: Paragraph[]): Paragraph[] {
  const wordCounts = countWords(paragraphs);

  return paragraphs.map((paragraph) => ({
    ...paragraph,
    text: paragraph.text.replace(AMBIGUOUS_TOKEN_PATTERN, (token) =>
      resolveToken(token, wordCounts),
    ),
  }));
}

function resolveToken(token: string, wordCounts: WordCounts) {
  const resolvedDropCap = token.includes(DROP_CAP_BREAK)
    ? resolveDropCap(token, wordCounts)
    : token;

  return resolvedDropCap.includes(HYPHEN_BREAK)
    ? resolveHyphenBreak(resolvedDropCap, wordCounts)
    : resolvedDropCap;
}

function resolveDropCap(token: string, wordCounts: WordCounts) {
  const [dropCap, rest] = token.split(DROP_CAP_BREAK);
  const firstWord = rest.split(HYPHEN_BREAK)[0];
  const joinedWordCount = wordCounts.get(normalizeWord(dropCap + firstWord)) ?? 0;
  const separateWordCount = wordCounts.get(normalizeWord(firstWord)) ?? 0;

  return joinedWordCount >= separateWordCount
    ? dropCap + rest
    : `${dropCap} ${rest}`;
}

function resolveHyphenBreak(token: string, wordCounts: WordCounts) {
  const joinedToken = token.replaceAll(HYPHEN_BREAK, "");
  const hyphenatedToken = token.replaceAll(HYPHEN_BREAK, "-");
  const joinedCount = wordCounts.get(normalizeWord(joinedToken)) ?? 0;
  const hyphenatedCount = wordCounts.get(normalizeWord(hyphenatedToken)) ?? 0;

  if (hyphenatedCount !== joinedCount) {
    return hyphenatedCount > joinedCount ? hyphenatedToken : joinedToken;
  }

  return isEncliticPronoun(token) ? hyphenatedToken : joinedToken;
}

function isEncliticPronoun(token: string) {
  const [beforeBreak, afterBreak] = token.split(HYPHEN_BREAK);
  const continuation = (
    afterBreak.match(LEADING_LETTERS_PATTERN)?.[0] ?? ""
  ).toLowerCase();

  if (ALWAYS_ENCLITIC.has(continuation)) return true;

  return (
    ENCLITIC_AFTER_ACCENT.has(continuation) &&
    ENDS_WITH_ACCENTED_VOWEL_PATTERN.test(beforeBreak.toLowerCase())
  );
}

function countWords(paragraphs: Paragraph[]): WordCounts {
  const wordCounts: WordCounts = new Map();

  for (const paragraph of paragraphs) {
    for (const token of paragraph.text.split(/\s+/)) {
      if (ANY_BREAK_PATTERN.test(token)) continue;

      const word = normalizeWord(token);
      if (word) wordCounts.set(word, (wordCounts.get(word) ?? 0) + 1);
    }
  }

  return wordCounts;
}

function normalizeWord(token: string) {
  return token.replace(EDGE_PUNCTUATION_PATTERN, "").toLowerCase();
}
