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
