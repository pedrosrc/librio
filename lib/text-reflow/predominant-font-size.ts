type SizedText = {
  fontSize: number;
  text: string;
};

/** The font size carrying the most characters, e.g. the running body text of a page or book. */
export function predominantFontSize(sizedTexts: SizedText[]): number {
  const textLengthByFontSize = new Map<number, number>();

  for (const { fontSize, text } of sizedTexts) {
    const roundedFontSize = roundFontSize(fontSize);
    textLengthByFontSize.set(
      roundedFontSize,
      (textLengthByFontSize.get(roundedFontSize) ?? 0) + text.length,
    );
  }

  let predominantSize = 0;
  let largestTextLength = -1;
  for (const [fontSize, textLength] of textLengthByFontSize) {
    if (textLength > largestTextLength) {
      predominantSize = fontSize;
      largestTextLength = textLength;
    }
  }

  return predominantSize;
}

export function roundFontSize(fontSize: number) {
  return Math.round(fontSize * 10) / 10;
}
