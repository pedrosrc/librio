import { describe, expect, test } from "vitest";
import { buildChapters } from "./build-chapters";
import type { Chapter, Paragraph } from "./types";

function paragraph(text: string, pageNumber: number, fontSize = 12): Paragraph {
  return { text, pageNumber, fontSize };
}

function chapterSummaries(chapters: Chapter[]) {
  return chapters.map((chapter) => ({
    title: chapter.title,
    startPageNumber: chapter.startPageNumber,
    paragraphs: chapter.paragraphs.map((chapterParagraph) => chapterParagraph.text),
  }));
}

const BODY_TEXT = "Um parágrafo longo o bastante para ser o corpo do texto.";

describe("buildChapters", () => {
  test("returns no chapters for a book without text", () => {
    expect(buildChapters([], { outline: [], fallbackTitle: "Livro" })).toEqual([]);
  });

  test("splits paragraphs by the PDF outline", () => {
    const chapters = buildChapters(
      [
        paragraph("Prefácio do editor.", 1),
        paragraph("Primeira carta.", 3),
        paragraph("Ainda a primeira.", 4),
        paragraph("Segunda carta.", 5),
      ],
      {
        outline: [
          { title: "Carta II", pageNumber: 5 },
          { title: "Carta I", pageNumber: 3 },
        ],
        fallbackTitle: "Livro",
      },
    );

    expect(chapterSummaries(chapters)).toEqual([
      { title: "Início", startPageNumber: 1, paragraphs: ["Prefácio do editor."] },
      {
        title: "Carta I",
        startPageNumber: 3,
        paragraphs: ["Primeira carta.", "Ainda a primeira."],
      },
      { title: "Carta II", startPageNumber: 5, paragraphs: ["Segunda carta."] },
    ]);
  });

  test("drops outline entries that receive no paragraphs", () => {
    const chapters = buildChapters([paragraph("Texto.", 2)], {
      outline: [
        { title: "Parte I", pageNumber: 2 },
        { title: "Capítulo 1", pageNumber: 2 },
      ],
      fallbackTitle: "Livro",
    });

    expect(chapters.map((chapter) => chapter.title)).toEqual(["Capítulo 1"]);
  });

  test("detects chapters from headings set in a larger font", () => {
    const chapters = buildChapters(
      [
        paragraph("Carta I", 1, 20),
        paragraph(BODY_TEXT, 1),
        paragraph(BODY_TEXT, 2),
        paragraph("Carta II", 3, 20),
        paragraph(BODY_TEXT, 3),
      ],
      { outline: [], fallbackTitle: "Livro" },
    );

    expect(chapterSummaries(chapters)).toEqual([
      { title: "Carta I", startPageNumber: 1, paragraphs: [BODY_TEXT, BODY_TEXT] },
      { title: "Carta II", startPageNumber: 3, paragraphs: [BODY_TEXT] },
    ]);
  });

  test("combines consecutive headings into one chapter title", () => {
    const chapters = buildChapters(
      [
        paragraph("Capítulo III", 7, 20),
        paragraph("A casa e o universo", 7, 16),
        paragraph(BODY_TEXT, 7),
      ],
      { outline: [], fallbackTitle: "Livro" },
    );

    expect(chapters.map((chapter) => chapter.title)).toEqual([
      "Capítulo III — A casa e o universo",
    ]);
  });

  test("keeps text before the first heading as front matter", () => {
    const chapters = buildChapters(
      [paragraph(BODY_TEXT, 1), paragraph("Carta I", 2, 20), paragraph(BODY_TEXT, 2)],
      { outline: [], fallbackTitle: "Livro" },
    );

    expect(chapters.map((chapter) => chapter.title)).toEqual(["Início", "Carta I"]);
  });

  test("does not treat long large-font passages as headings", () => {
    const longEmphasis = "Uma citação em destaque ".repeat(6).trim();
    const chapters = buildChapters(
      [paragraph(BODY_TEXT, 1), paragraph(longEmphasis, 1, 18), paragraph(BODY_TEXT, 2)],
      { outline: [], fallbackTitle: "Cartas a um Jovem Poeta" },
    );

    expect(chapterSummaries(chapters)).toEqual([
      {
        title: "Cartas a um Jovem Poeta",
        startPageNumber: 1,
        paragraphs: [BODY_TEXT, longEmphasis, BODY_TEXT],
      },
    ]);
  });

  test("falls back to a single chapter titled after the book", () => {
    const chapters = buildChapters([paragraph(BODY_TEXT, 2), paragraph(BODY_TEXT, 3)], {
      outline: [],
      fallbackTitle: "Cartas a um Jovem Poeta",
    });

    expect(chapterSummaries(chapters)).toEqual([
      {
        title: "Cartas a um Jovem Poeta",
        startPageNumber: 2,
        paragraphs: [BODY_TEXT, BODY_TEXT],
      },
    ]);
  });
});
