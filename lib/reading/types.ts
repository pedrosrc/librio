/** Where the reader stopped: a paragraph of a chapter, plus the PDF page it came from. */
export type ReadingPosition = {
  chapterIndex: number;
  paragraphIndex: number;
  pageNumber: number;
};

export type ReadingProgress = ReadingPosition & {
  bookId: string;
  updatedAt: number;
};

/** A place in the reflowed text: a character offset within a paragraph of a chapter. */
export type TextPoint = {
  paragraphIndex: number;
  offset: number;
};

/** A passage of the reflowed text the reader highlighted; it may span paragraphs of one chapter. */
export type Highlight = {
  bookId: string;
  id: string;
  chapterIndex: number;
  start: TextPoint;
  /** Exclusive: the passage ends just before this character. */
  end: TextPoint;
  /** The passage itself, kept so lists can show it without loading the book's content. */
  text: string;
  /** The PDF page where the passage starts. */
  pageNumber: number;
  createdAt: number;
  /** What the reader wrote about the passage; absent when they wrote nothing. */
  note?: string;
};

/** A PDF page the reader marked to come back to; the same page in both reading modes. */
export type Bookmark = {
  bookId: string;
  pageNumber: number;
  createdAt: number;
};
