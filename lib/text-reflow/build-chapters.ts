import type { Chapter, ChapterStart, Paragraph } from "./types";

const FRONT_MATTER_TITLE = "Início";
const HEADING_FONT_SIZE_RATIO = 1.25;
const HEADING_MAX_LENGTH = 120;
const HEADING_TITLE_SEPARATOR = " — ";

type BuildChaptersOptions = {
  outline: ChapterStart[];
  fallbackTitle: string;
};

export function buildChapters(
  paragraphs: Paragraph[],
  { outline, fallbackTitle }: BuildChaptersOptions,
): Chapter[] {
  if (paragraphs.length === 0) return [];
  if (outline.length > 0) return splitByOutline(paragraphs, outline);

  const chaptersFromHeadings = splitByHeadings(paragraphs);
  if (chaptersFromHeadings.length > 0) return chaptersFromHeadings;

  return [
    {
      title: fallbackTitle,
      startPageNumber: paragraphs[0].pageNumber,
      paragraphs,
    },
  ];
}

function splitByOutline(
  paragraphs: Paragraph[],
  outline: ChapterStart[],
): Chapter[] {
  const sortedOutline = [...outline].sort(
    (first, second) => first.pageNumber - second.pageNumber,
  );
  const frontMatter = createFrontMatter(paragraphs[0].pageNumber);
  const chapters: Chapter[] = sortedOutline.map((chapterStart) => ({
    title: chapterStart.title,
    startPageNumber: chapterStart.pageNumber,
    paragraphs: [],
  }));

  for (const paragraph of paragraphs) {
    const owningChapter =
      chapters.findLast(
        (chapter) => chapter.startPageNumber <= paragraph.pageNumber,
      ) ?? frontMatter;
    owningChapter.paragraphs.push(paragraph);
  }

  return [frontMatter, ...chapters].filter(
    (chapter) => chapter.paragraphs.length > 0,
  );
}

function splitByHeadings(paragraphs: Paragraph[]): Chapter[] {
  const bodyFontSize = findBodyFontSize(paragraphs);
  const isHeading = (paragraph: Paragraph) =>
    paragraph.fontSize >= bodyFontSize * HEADING_FONT_SIZE_RATIO &&
    paragraph.text.length <= HEADING_MAX_LENGTH;

  if (!paragraphs.some(isHeading)) return [];

  const chapters: Chapter[] = [createFrontMatter(paragraphs[0].pageNumber)];
  let previousWasHeading = false;

  for (const paragraph of paragraphs) {
    const currentChapter = chapters[chapters.length - 1];

    if (!isHeading(paragraph)) {
      currentChapter.paragraphs.push(paragraph);
      previousWasHeading = false;
      continue;
    }

    if (previousWasHeading) {
      currentChapter.title += `${HEADING_TITLE_SEPARATOR}${paragraph.text}`;
    } else {
      chapters.push({
        title: paragraph.text,
        startPageNumber: paragraph.pageNumber,
        paragraphs: [],
      });
    }
    previousWasHeading = true;
  }

  const [frontMatter, ...headingChapters] = chapters;

  return frontMatter.paragraphs.length > 0
    ? [frontMatter, ...headingChapters]
    : headingChapters;
}

function createFrontMatter(startPageNumber: number): Chapter {
  return { title: FRONT_MATTER_TITLE, startPageNumber, paragraphs: [] };
}

/** The font size carrying the most text, which is the running body text in a book. */
function findBodyFontSize(paragraphs: Paragraph[]) {
  const textLengthByFontSize = new Map<number, number>();

  for (const paragraph of paragraphs) {
    const fontSize = Math.round(paragraph.fontSize * 10) / 10;
    textLengthByFontSize.set(
      fontSize,
      (textLengthByFontSize.get(fontSize) ?? 0) + paragraph.text.length,
    );
  }

  let bodyFontSize = 0;
  let largestTextLength = -1;
  for (const [fontSize, textLength] of textLengthByFontSize) {
    if (textLength > largestTextLength) {
      bodyFontSize = fontSize;
      largestTextLength = textLength;
    }
  }

  return bodyFontSize;
}
