/** A run of text positioned on a PDF page. Coordinates follow PDF space: y grows upwards. */
export type TextFragment = {
  text: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
};

export type Paragraph = {
  text: string;
  pageNumber: number;
  fontSize: number;
};

export type ChapterStart = {
  title: string;
  pageNumber: number;
};

export type Chapter = {
  title: string;
  startPageNumber: number;
  paragraphs: Paragraph[];
};
