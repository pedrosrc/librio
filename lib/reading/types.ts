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

/** A PDF page the reader marked to come back to; the same page in both reading modes. */
export type Bookmark = {
  bookId: string;
  pageNumber: number;
  createdAt: number;
};
