import type { TextItem, TextMarkedContent } from "pdfjs-dist/types/src/display/api";
import { describe, expect, test } from "vitest";
import { toTextFragments } from "./text-fragments";

function textItem(str: string, transform: number[], width: number): TextItem {
  return { str, dir: "ltr", transform, width, height: 12, fontName: "f1", hasEOL: false };
}

describe("toTextFragments", () => {
  test("reads position, width and font size from the text matrix", () => {
    expect(toTextFragments([textItem("Carta", [12, 0, 0, 12, 72, 700], 30)])).toEqual([
      { text: "Carta", x: 72, y: 700, width: 30, fontSize: 12 },
    ]);
  });

  test("derives the font size of skewed text from the vertical axis", () => {
    const [fragment] = toTextFragments([textItem("itálico", [10, 0, 3, 4, 72, 700], 40)]);

    expect(fragment.fontSize).toBe(5);
  });

  test("skips marked-content entries", () => {
    const markedContent: TextMarkedContent = { type: "beginMarkedContent", id: "" };

    expect(toTextFragments([markedContent])).toEqual([]);
  });
});
