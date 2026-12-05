import { describe, expect, test } from "vitest";
import {
  buildPageParagraphs,
  mergeParagraphsAcrossPages,
} from "./build-paragraphs";
import type { Paragraph, TextFragment } from "./types";

const LINE_HEIGHT = 16;
const TOP_OF_PAGE = 700;

type FragmentOptions = Partial<Omit<TextFragment, "text">>;

function fragment(text: string, options: FragmentOptions = {}): TextFragment {
  const fontSize = options.fontSize ?? 12;

  return {
    text,
    x: 72,
    y: TOP_OF_PAGE,
    width: text.length * fontSize * 0.5,
    fontSize,
    ...options,
  };
}

/** One fragment per line, stacked downwards with a regular line height. */
function lines(texts: string[], options: FragmentOptions = {}): TextFragment[] {
  const startY = options.y ?? TOP_OF_PAGE;

  return texts.map((text, index) =>
    fragment(text, { ...options, y: startY - index * LINE_HEIGHT }),
  );
}

function paragraphTexts(paragraphs: Paragraph[]) {
  return paragraphs.map((paragraph) => paragraph.text);
}

describe("buildPageParagraphs", () => {
  test("joins consecutive lines of a paragraph with spaces", () => {
    const paragraphs = buildPageParagraphs(
      lines(["Você me pergunta se os seus", "versos são bons."]),
      3,
    );

    expect(paragraphs).toEqual([
      { text: "Você me pergunta se os seus versos são bons.", pageNumber: 3, fontSize: 12 },
    ]);
  });

  test("merges fragments that share a baseline into one line", () => {
    const paragraphs = buildPageParagraphs(
      [
        fragment("Ninguém", { x: 72, width: 42 }),
        fragment("pode", { x: 118, width: 24 }),
        fragment(",", { x: 142, width: 3, y: TOP_OF_PAGE + 0.5 }),
        fragment(" ajudá-lo.", { x: 145, width: 50 }),
      ],
      1,
    );

    expect(paragraphTexts(paragraphs)).toEqual(["Ninguém pode, ajudá-lo."]);
  });

  test("removes hyphenation between lines", () => {
    const paragraphs = buildPageParagraphs(
      lines(["uma longa e solitária medi-", "tação sobre a escrita."]),
      1,
    );

    expect(paragraphTexts(paragraphs)).toEqual([
      "uma longa e solitária meditação sobre a escrita.",
    ]);
  });

  test("keeps hyphens of compound words before uppercase continuations", () => {
    const paragraphs = buildPageParagraphs(lines(["Ele leu o Anti-", "Édipo inteiro."]), 1);

    expect(paragraphTexts(paragraphs)).toEqual(["Ele leu o Anti- Édipo inteiro."]);
  });

  test("starts a new paragraph after a larger vertical gap", () => {
    const paragraphs = buildPageParagraphs(
      [
        ...lines(["Primeira linha", "segunda linha."]),
        ...lines(["Outro parágrafo", "continua aqui."], {
          y: TOP_OF_PAGE - LINE_HEIGHT * 3,
        }),
      ],
      1,
    );

    expect(paragraphTexts(paragraphs)).toEqual([
      "Primeira linha segunda linha.",
      "Outro parágrafo continua aqui.",
    ]);
  });

  test("starts a new paragraph on first-line indentation", () => {
    const paragraphs = buildPageParagraphs(
      [
        fragment("Termina aqui.", { y: TOP_OF_PAGE }),
        fragment("Começa outro", { x: 96, y: TOP_OF_PAGE - LINE_HEIGHT }),
        fragment("parágrafo.", { y: TOP_OF_PAGE - LINE_HEIGHT * 2 }),
      ],
      1,
    );

    expect(paragraphTexts(paragraphs)).toEqual([
      "Termina aqui.",
      "Começa outro parágrafo.",
    ]);
  });

  test("keeps an evenly indented block quote as a single paragraph", () => {
    const paragraphs = buildPageParagraphs(
      lines(["Ame as suas perguntas", "como quartos fechados."], { x: 108 }),
      1,
    );

    expect(paragraphTexts(paragraphs)).toEqual([
      "Ame as suas perguntas como quartos fechados.",
    ]);
  });

  test("separates text set in a different font size", () => {
    const paragraphs = buildPageParagraphs(
      [
        fragment("Carta IV", { fontSize: 20, y: TOP_OF_PAGE }),
        fragment("Meu caro senhor,", { y: TOP_OF_PAGE - 24 }),
      ],
      1,
    );

    expect(paragraphs).toEqual([
      { text: "Carta IV", pageNumber: 1, fontSize: 20 },
      { text: "Meu caro senhor,", pageNumber: 1, fontSize: 12 },
    ]);
  });

  test("drops lines that contain only a page number", () => {
    const paragraphs = buildPageParagraphs(
      [...lines(["Texto da página."]), fragment("94", { y: 40 })],
      94,
    );

    expect(paragraphTexts(paragraphs)).toEqual(["Texto da página."]);
  });

  test("ignores empty and whitespace-only fragments", () => {
    const paragraphs = buildPageParagraphs(
      [fragment(""), fragment("   ", { y: 680 })],
      1,
    );

    expect(paragraphs).toEqual([]);
  });
});

describe("mergeParagraphsAcrossPages", () => {
  function paragraph(text: string, pageNumber: number, fontSize = 12): Paragraph {
    return { text, pageNumber, fontSize };
  }

  test("joins a sentence that continues on the next page", () => {
    const merged = mergeParagraphsAcrossPages([
      [paragraph("Fim da página e uma frase que", 1)],
      [paragraph("continua aqui.", 2), paragraph("Novo parágrafo.", 2)],
    ]);

    expect(merged).toEqual([
      paragraph("Fim da página e uma frase que continua aqui.", 1),
      paragraph("Novo parágrafo.", 2),
    ]);
  });

  test("joins hyphenated words split across pages", () => {
    const merged = mergeParagraphsAcrossPages([
      [paragraph("uma palavra divi-", 1)],
      [paragraph("dida entre páginas.", 2)],
    ]);

    expect(paragraphTexts(merged)).toEqual(["uma palavra dividida entre páginas."]);
  });

  test("keeps paragraphs apart when the previous one is complete", () => {
    const merged = mergeParagraphsAcrossPages([
      [paragraph("Uma frase completa.", 1)],
      [paragraph("começa em minúscula, mas é outro parágrafo.", 2)],
    ]);

    expect(merged).toHaveLength(2);
  });

  test("keeps paragraphs apart when the next page starts with uppercase", () => {
    const merged = mergeParagraphsAcrossPages([
      [paragraph("Sem pontuação final", 1)],
      [paragraph("Título Seguinte", 2)],
    ]);

    expect(merged).toHaveLength(2);
  });

  test("keeps paragraphs apart when font sizes differ", () => {
    const merged = mergeParagraphsAcrossPages([
      [paragraph("texto do corpo sem ponto", 1)],
      [paragraph("nota de rodapé", 2, 8)],
    ]);

    expect(merged).toHaveLength(2);
  });

  test("skips pages without paragraphs", () => {
    const merged = mergeParagraphsAcrossPages([
      [paragraph("Antes da página em branco e", 1)],
      [],
      [paragraph("depois dela.", 3)],
    ]);

    expect(paragraphTexts(merged)).toEqual([
      "Antes da página em branco e depois dela.",
    ]);
  });
});
