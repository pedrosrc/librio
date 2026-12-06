import { describe, expect, test } from "vitest";
import { excerptAround, findMatches, foldQuery, foldText, includesQuery } from "./text-search";

describe("foldText", () => {
  test("lowers the case and drops the accents, keeping where each character came from", () => {
    expect(foldText("Solidão É")).toEqual({ text: "solidao e", sourceIndexes: [0, 1, 2, 3, 4, 5, 6, 7, 8] });
  });

  test("keeps track of accents written as separate marks", () => {
    expect(foldText("não")).toEqual({ text: "nao", sourceIndexes: [0, 1, 3] });
  });
});

describe("foldQuery", () => {
  test("trims and collapses the spaces of the query", () => {
    expect(foldQuery("  Amar   a Solidão ")).toBe("amar a solidao");
  });
});

describe("findMatches", () => {
  test("finds every occurrence regardless of case and accents, in the original positions", () => {
    const text = "A solidão é grande; ame a SOLIDAO.";

    expect(findMatches(foldText(text), "solidao")).toEqual([
      { start: 2, end: 9 },
      { start: 26, end: 33 },
    ]);
  });

  test("maps a match back over accents written as separate marks", () => {
    const text = "Diga não.";

    expect(findMatches(foldText(text), "nao")).toEqual([{ start: 5, end: 9 }]);
  });

  test("does not count overlapping occurrences twice", () => {
    expect(findMatches(foldText("aaaa"), "aa")).toEqual([
      { start: 0, end: 2 },
      { start: 2, end: 4 },
    ]);
  });

  test("finds nothing for an empty query", () => {
    expect(findMatches(foldText("texto"), "")).toEqual([]);
  });
});

describe("includesQuery", () => {
  test("tells whether a text has the folded query", () => {
    expect(includesQuery("Cartas a um Jovem Poeta", "jovem")).toBe(true);
    expect(includesQuery("Rainer Maria Rilke", "rilque")).toBe(false);
  });
});

describe("excerptAround", () => {
  test("shows a short text whole, marking every match", () => {
    const text = "Ame a solidão e a solidão o amará.";

    expect(excerptAround(text, findMatches(foldText(text), "solidao"))).toEqual({
      segments: [
        { text: "Ame a ", isMatch: false },
        { text: "solidão", isMatch: true },
        { text: " e a ", isMatch: false },
        { text: "solidão", isMatch: true },
        { text: " o amará.", isMatch: false },
      ],
      startsInside: false,
      endsInside: false,
    });
  });

  test("cuts a long text around its first match, between words", () => {
    const words = Array.from({ length: 60 }, (_, index) => `palavra${index}`);
    words[30] = "solidão";
    const text = words.join(" ");

    const excerpt = excerptAround(text, findMatches(foldText(text), "solidao"));
    const excerptText = excerpt.segments.map((segment) => segment.text).join("");

    expect(excerpt.startsInside).toBe(true);
    expect(excerpt.endsInside).toBe(true);
    expect(excerptText.startsWith("palavra")).toBe(true);
    expect(excerptText.endsWith(" ")).toBe(false);
    expect(excerptText.length).toBeLessThan(220);
    expect(excerpt.segments.filter((segment) => segment.isMatch)).toEqual([{ text: "solidão", isMatch: true }]);
  });
});
