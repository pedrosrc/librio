import { afterEach, describe, expect, test, vi } from "vitest";
import type { Paragraph } from "@/lib/text-reflow/types";
import {
  compareHighlights,
  createHighlight,
  paragraphSegments,
  passageText,
  withNote,
} from "./highlights";
import type { Highlight } from "./types";

const paragraph = (text: string, pageNumber: number): Paragraph => ({ text, pageNumber, fontSize: 11 });

const paragraphs = [
  paragraph("Ninguém pode aconselhá-lo nem ajudá-lo.", 12),
  paragraph("Volte-se para si mesmo.", 12),
  paragraph("Investigue o motivo que o impele a escrever.", 13),
];

function highlight(id: string, start: [number, number], end: [number, number], chapterIndex = 0): Highlight {
  return {
    bookId: "cartas",
    id,
    chapterIndex,
    start: { paragraphIndex: start[0], offset: start[1] },
    end: { paragraphIndex: end[0], offset: end[1] },
    text: "",
    pageNumber: 12,
    createdAt: 0,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("createHighlight", () => {
  test("highlights a passage, keeping its text and the page where it starts", () => {
    vi.spyOn(Date, "now").mockReturnValue(5_000);

    const { highlight: created, replacedHighlights } = createHighlight({
      bookId: "cartas",
      chapterIndex: 1,
      paragraphs,
      range: { start: { paragraphIndex: 1, offset: 0 }, end: { paragraphIndex: 2, offset: 12 } },
      chapterHighlights: [],
    });

    expect(created).toMatchObject({
      bookId: "cartas",
      chapterIndex: 1,
      start: { paragraphIndex: 1, offset: 0 },
      end: { paragraphIndex: 2, offset: 12 },
      text: "Volte-se para si mesmo.\nInvestigue o",
      pageNumber: 12,
      createdAt: 5_000,
    });
    expect(created.id).toEqual(expect.any(String));
    expect(created).not.toHaveProperty("note");
    expect(replacedHighlights).toEqual([]);
  });

  test("joins the highlights the passage overlaps into one", () => {
    const before = highlight("before", [0, 4], [0, 20]);
    const after = highlight("after", [1, 10], [2, 5]);
    const untouched = highlight("untouched", [2, 30], [2, 40]);

    const { highlight: created, replacedHighlights } = createHighlight({
      bookId: "cartas",
      chapterIndex: 0,
      paragraphs,
      range: { start: { paragraphIndex: 0, offset: 10 }, end: { paragraphIndex: 1, offset: 12 } },
      chapterHighlights: [before, after, untouched],
    });

    expect(created.start).toEqual({ paragraphIndex: 0, offset: 4 });
    expect(created.end).toEqual({ paragraphIndex: 2, offset: 5 });
    expect(replacedHighlights).toEqual([before, after]);
  });

  test("keeps the notes of the highlights it joins, in reading order", () => {
    const later = { ...highlight("later", [1, 10], [2, 5]), note: "Segunda nota" };
    const unnoted = highlight("unnoted", [1, 0], [1, 5]);
    const earlier = { ...highlight("earlier", [0, 4], [0, 20]), note: "Primeira nota" };

    const { highlight: created } = createHighlight({
      bookId: "cartas",
      chapterIndex: 0,
      paragraphs,
      range: { start: { paragraphIndex: 0, offset: 10 }, end: { paragraphIndex: 1, offset: 12 } },
      chapterHighlights: [later, unnoted, earlier],
    });

    expect(created.note).toBe("Primeira nota\n\nSegunda nota");
  });

  test("keeps highlights that only touch the passage apart", () => {
    const touching = highlight("touching", [0, 0], [0, 10]);

    const { replacedHighlights } = createHighlight({
      bookId: "cartas",
      chapterIndex: 0,
      paragraphs,
      range: { start: { paragraphIndex: 0, offset: 10 }, end: { paragraphIndex: 0, offset: 20 } },
      chapterHighlights: [touching],
    });

    expect(replacedHighlights).toEqual([]);
  });
});

describe("withNote", () => {
  test("writes the note without its blank ends", () => {
    expect(withNote(highlight("passage", [0, 0], [0, 5]), "  Uma nota.\n").note).toBe("Uma nota.");
  });

  test("removes the note when it is blank", () => {
    const noted = { ...highlight("passage", [0, 0], [0, 5]), note: "Uma nota." };

    expect(withNote(noted, "  \n ")).not.toHaveProperty("note");
    expect(noted.note).toBe("Uma nota.");
  });
});

describe("passageText", () => {
  test("leaves out the blank ends of the paragraphs a passage spans", () => {
    expect(
      passageText(paragraphs, { start: { paragraphIndex: 0, offset: 39 }, end: { paragraphIndex: 1, offset: 8 } }),
    ).toBe("Volte-se");
  });
});

describe("paragraphSegments", () => {
  const text = "Volte-se para si mesmo.";

  test("splits a paragraph into highlighted runs and the runs between them", () => {
    expect(
      paragraphSegments(text, 1, [highlight("first", [1, 0], [1, 8]), highlight("second", [1, 14], [1, 16])]),
    ).toEqual([
      { text: "Volte-se", highlightId: "first" },
      { text: " para ", highlightId: null },
      { text: "si", highlightId: "second" },
      { text: " mesmo.", highlightId: null },
    ]);
  });

  test("highlights the part of a paragraph inside a passage that spans several", () => {
    expect(paragraphSegments(text, 1, [highlight("spanning", [0, 5], [2, 3])])).toEqual([
      { text, highlightId: "spanning" },
    ]);
    expect(paragraphSegments(text, 1, [highlight("ending", [0, 5], [1, 8])])).toEqual([
      { text: "Volte-se", highlightId: "ending" },
      { text: " para si mesmo.", highlightId: null },
    ]);
  });

  test("leaves a paragraph without highlights whole", () => {
    expect(paragraphSegments(text, 1, [highlight("elsewhere", [2, 0], [2, 5])])).toEqual([
      { text, highlightId: null },
    ]);
  });
});

describe("compareHighlights", () => {
  test("orders highlights as they appear in the book", () => {
    const later = highlight("later", [0, 2], [0, 5], 1);
    const earlier = highlight("earlier", [3, 0], [3, 5], 0);
    const middle = highlight("middle", [0, 0], [0, 1], 1);

    expect([later, earlier, middle].sort(compareHighlights).map(({ id }) => id)).toEqual([
      "earlier",
      "middle",
      "later",
    ]);
  });
});
