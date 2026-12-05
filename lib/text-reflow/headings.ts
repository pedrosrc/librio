import type { Paragraph } from "./types";

const HEADING_FONT_SIZE_RATIO = 1.25;
const HEADING_MAX_LENGTH = 120;

/** A short paragraph set noticeably larger than the running text. */
export function isHeading(paragraph: Paragraph, bodyFontSize: number) {
  return (
    paragraph.fontSize >= bodyFontSize * HEADING_FONT_SIZE_RATIO &&
    paragraph.text.length <= HEADING_MAX_LENGTH
  );
}
