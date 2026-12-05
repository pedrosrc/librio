import { describe, expect, test } from "vitest";
import { buildChapters } from "./build-chapters";
import { reflowPages } from "./reflow-pages";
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
  const lineHeight = options.fontSize ? options.fontSize * 1.33 : LINE_HEIGHT;

  return texts.map((text, index) =>
    fragment(text, { ...options, y: startY - index * lineHeight }),
  );
}

function paragraphTexts(paragraphs: Paragraph[]) {
  return paragraphs.map((paragraph) => paragraph.text);
}

function reflowSinglePage(fragments: TextFragment[]) {
  return paragraphTexts(reflowPages([fragments]));
}

describe("reflowPages — lines and paragraphs", () => {
  test("joins consecutive lines of a paragraph and numbers pages from one", () => {
    const paragraphs = reflowPages([
      [],
      lines(["Você me pergunta se os seus", "versos são bons."]),
    ]);

    expect(paragraphs).toEqual([
      { text: "Você me pergunta se os seus versos são bons.", pageNumber: 2, fontSize: 12 },
    ]);
  });

  test("merges fragments that share a baseline into one line", () => {
    const paragraphs = reflowSinglePage([
      fragment("Ninguém", { x: 72, width: 42 }),
      fragment("pode", { x: 118, width: 24 }),
      fragment(",", { x: 142, width: 3, y: TOP_OF_PAGE + 0.5 }),
      fragment(" ajudá-lo.", { x: 145, width: 50 }),
    ]);

    expect(paragraphs).toEqual(["Ninguém pode, ajudá-lo."]);
  });

  test("starts a new line when a fragment jumps back to the left margin", () => {
    const paragraphs = reflowSinglePage([
      fragment("Primeira linha muito longa", { width: 150, y: 700 }),
      fragment("seguinte.", { x: 72, y: 697 }),
    ]);

    expect(paragraphs).toEqual(["Primeira linha muito longa seguinte."]);
  });

  test("starts a new paragraph after a larger vertical gap", () => {
    const paragraphs = reflowSinglePage([
      ...lines(["Primeira linha", "segunda linha."]),
      ...lines(["Outro parágrafo", "continua aqui."], {
        y: TOP_OF_PAGE - LINE_HEIGHT * 3,
      }),
    ]);

    expect(paragraphs).toEqual([
      "Primeira linha segunda linha.",
      "Outro parágrafo continua aqui.",
    ]);
  });

  test("starts a new paragraph on first-line indentation", () => {
    const paragraphs = reflowSinglePage([
      fragment("Termina aqui.", { y: TOP_OF_PAGE }),
      fragment("Começa outro", { x: 96, y: TOP_OF_PAGE - LINE_HEIGHT }),
      fragment("parágrafo.", { y: TOP_OF_PAGE - LINE_HEIGHT * 2 }),
    ]);

    expect(paragraphs).toEqual(["Termina aqui.", "Começa outro parágrafo."]);
  });

  test("keeps an evenly indented block quote as a single paragraph", () => {
    const paragraphs = reflowSinglePage(
      lines(["Ame as suas perguntas", "como quartos fechados."], { x: 108 }),
    );

    expect(paragraphs).toEqual(["Ame as suas perguntas como quartos fechados."]);
  });

  test("separates text set in a different font size", () => {
    const paragraphs = reflowPages([
      [
        fragment("Carta IV", { fontSize: 20, y: TOP_OF_PAGE }),
        fragment("Meu caro senhor,", { y: TOP_OF_PAGE - 24 }),
      ],
    ]);

    expect(paragraphs).toEqual([
      { text: "Carta IV", pageNumber: 1, fontSize: 20 },
      { text: "Meu caro senhor,", pageNumber: 1, fontSize: 12 },
    ]);
  });

  test("ignores empty and whitespace-only fragments", () => {
    expect(reflowPages([[fragment(""), fragment("   ", { y: 680 })]])).toEqual([]);
  });
});

describe("reflowPages — drop caps", () => {
  const bodyLines = [
    fragment("antiga no alto da serra, onde o", { fontSize: 10, x: 100, y: 687 }),
    fragment("vento chegava antes da manhã.", { fontSize: 10, x: 72, y: 674 }),
  ];

  test("joins a drop cap on the first baseline with the body text", () => {
    const paragraphs = reflowPages([
      [
        fragment("E", { fontSize: 30, x: 72, y: 700, width: 22 }),
        fragment("ra uma vez uma casa muito", { fontSize: 10, x: 100, y: 700 }),
        ...bodyLines,
      ],
    ]);

    expect(paragraphs).toEqual([
      {
        text: "Era uma vez uma casa muito antiga no alto da serra, onde o vento chegava antes da manhã.",
        pageNumber: 1,
        fontSize: 10,
      },
    ]);
  });

  test("keeps a drop cap apart when it is a word of its own", () => {
    const paragraphs = reflowPages([
      [
        fragment("O", { fontSize: 30, x: 72, y: 700, width: 22 }),
        fragment("homem esperava na estação", { fontSize: 10, x: 100, y: 700 }),
        fragment("sem saber o que dizer.", { fontSize: 10, x: 72, y: 687 }),
      ],
      lines(["Depois, o homem partiu."], { fontSize: 10 }),
    ]);

    expect(paragraphTexts(paragraphs)[0]).toBe(
      "O homem esperava na estação sem saber o que dizer.",
    );
  });

  test("attaches a drop cap set on its own line to the following line", () => {
    const paragraphs = reflowPages([
      [
        fragment("E", { fontSize: 30, x: 72, y: 690, width: 22 }),
        fragment("ra uma vez uma casa muito", { fontSize: 10, x: 100, y: 700 }),
        ...bodyLines,
      ],
    ]);

    expect(paragraphTexts(paragraphs)).toEqual([
      "Era uma vez uma casa muito antiga no alto da serra, onde o vento chegava antes da manhã.",
    ]);
    expect(paragraphs[0].fontSize).toBe(10);
  });

  test("does not turn the opening of a chapter into a fake heading", () => {
    const paragraphs = reflowPages([
      [
        fragment("E", { fontSize: 30, x: 72, y: 690, width: 22 }),
        fragment("ra uma vez uma casa muito", { fontSize: 10, x: 100, y: 700 }),
        ...bodyLines,
      ],
    ]);

    const chapters = buildChapters(paragraphs, { outline: [], fallbackTitle: "Livro" });

    expect(chapters.map((chapter) => chapter.title)).toEqual(["Livro"]);
  });
});

describe("reflowPages — one-letter chapter numerals", () => {
  const chapterText = [
    fragment("Era uma vez uma casa antiga no alto.", { y: 600 }),
    fragment("O vento soprava forte naquela noite.", { y: 584 }),
  ];

  test.each([
    ["centered well above the text", fragment("I", { fontSize: 30, x: 300, y: 720, width: 10 })],
    ["at the margin just above the text", fragment("I", { fontSize: 30, x: 72, y: 630, width: 10 })],
    ["aligned with the text, close above it", fragment("V", { fontSize: 30, x: 72, y: 620, width: 18 })],
  ])("keeps a numeral %s as its own chapter", (_placement, numeral) => {
    const paragraphs = reflowPages([[numeral, ...chapterText]]);
    const chapters = buildChapters(paragraphs, { outline: [], fallbackTitle: "Livro" });

    expect(chapters.map((chapter) => chapter.title)).toEqual([numeral.text]);
    expect(paragraphTexts(chapters[0].paragraphs)).toEqual([
      "Era uma vez uma casa antiga no alto. O vento soprava forte naquela noite.",
    ]);
  });
});

describe("reflowPages — page numbers", () => {
  test("drops page numbers at the bottom and top of the page", () => {
    const paragraphs = reflowSinglePage([
      fragment("12", { y: 760 }),
      ...lines(["Texto da página."]),
      fragment("13", { y: 40 }),
    ]);

    expect(paragraphs).toEqual(["Texto da página."]);
  });

  test("keeps a chapter number set larger than the body text", () => {
    const paragraphs = reflowPages([
      [
        fragment("3", { fontSize: 24, y: 720 }),
        fragment("A casa e o universo", { fontSize: 18, y: 690 }),
        ...lines(["Texto do capítulo que começa aqui.", "E continua na linha seguinte."], {
          y: 650,
        }),
      ],
    ]);

    const chapters = buildChapters(paragraphs, { outline: [], fallbackTitle: "Livro" });

    expect(chapters.map((chapter) => chapter.title)).toEqual([
      "3 — A casa e o universo",
    ]);
  });

  test("keeps digit-only lines in the middle of the page", () => {
    const paragraphs = reflowSinglePage(
      lines(["O romance foi publicado em", "1984", "pela primeira vez."]),
    );

    expect(paragraphs).toEqual(["O romance foi publicado em 1984 pela primeira vez."]);
  });
});

describe("reflowPages — across pages", () => {
  test("joins a sentence that continues on the next page", () => {
    const paragraphs = reflowPages([
      lines(["Fim da página e uma frase que"]),
      lines(["continua aqui."]),
    ]);

    expect(paragraphs).toEqual([
      { text: "Fim da página e uma frase que continua aqui.", pageNumber: 1, fontSize: 12 },
    ]);
  });

  test("keeps paragraphs apart when the previous one is complete", () => {
    const paragraphs = reflowPages([
      lines(["Uma frase completa."]),
      lines(["começa em minúscula, mas é outro parágrafo."]),
    ]);

    expect(paragraphs).toHaveLength(2);
  });

  test("keeps paragraphs apart when the next page starts with uppercase", () => {
    const paragraphs = reflowPages([lines(["Sem pontuação final"]), lines(["Título Seguinte"])]);

    expect(paragraphs).toHaveLength(2);
  });

  test("keeps paragraphs apart when font sizes differ", () => {
    const paragraphs = reflowPages([
      lines(["texto do corpo sem ponto"]),
      lines(["nota de rodapé"], { fontSize: 8 }),
    ]);

    expect(paragraphs).toHaveLength(2);
  });

  test("skips pages without text", () => {
    const paragraphs = reflowPages([
      lines(["Antes da página em branco e"]),
      [],
      lines(["depois dela."]),
    ]);

    expect(paragraphTexts(paragraphs)).toEqual([
      "Antes da página em branco e depois dela.",
    ]);
  });
});

describe("reflowPages — hyphenation", () => {
  function reflowBrokenLine(firstLine: string, secondLine: string, otherText: string[] = []) {
    const [paragraph] = reflowPages([
      lines([firstLine, secondLine]),
      ...otherText.map((text) => lines([text])),
    ]);

    return paragraph.text;
  }

  test.each([
    ["uma longa medi-", "tação.", "uma longa meditação."],
    ["Era um homem for-", "te e calado.", "Era um homem forte e calado."],
    ["Disse o seu no-", "me baixinho.", "Disse o seu nome baixinho."],
    ["Voltou para a esco-", "la cedo.", "Voltou para a escola cedo."],
    ["Montou no cava-", "lo e partiu.", "Montou no cavalo e partiu."],
  ])("joins a word split by hyphenation: %s / %s", (firstLine, secondLine, expected) => {
    expect(reflowBrokenLine(firstLine, secondLine)).toBe(expected);
  });

  test.each([
    ["Ele então disse-", "lhe que voltaria.", "Ele então disse-lhe que voltaria."],
    ["Dir-", "lhe-ei amanhã.", "Dir-lhe-ei amanhã."],
    ["Queria fazê-", "lo naquela noite.", "Queria fazê-lo naquela noite."],
    ["Ia comprá-", "las depois.", "Ia comprá-las depois."],
  ])("keeps the hyphen of enclitic pronouns: %s / %s", (firstLine, secondLine, expected) => {
    expect(reflowBrokenLine(firstLine, secondLine)).toBe(expected);
  });

  test("keeps a single hyphen when it is repeated on the next line", () => {
    expect(reflowBrokenLine("Esqueceu o guarda-", "-chuva na estação.")).toBe(
      "Esqueceu o guarda-chuva na estação.",
    );
  });

  test("keeps the hyphen when the book uses the hyphenated word elsewhere", () => {
    expect(
      reflowBrokenLine("Esqueceu o guarda-", "chuva na estação.", [
        "Abriu o guarda-chuva vermelho.",
      ]),
    ).toBe("Esqueceu o guarda-chuva na estação.");
  });

  test("keeps the hyphen of other enclitics found elsewhere in the book", () => {
    expect(
      reflowBrokenLine("O silêncio tornou-", "se pesado.", ["Tudo tornou-se claro."]),
    ).toBe("O silêncio tornou-se pesado.");
  });

  test("joins the word when the book uses it unhyphenated elsewhere", () => {
    expect(
      reflowBrokenLine("Talvez se asseme-", "lhe ao pai.", ["Que nada se assemelhe."]),
    ).toBe("Talvez se assemelhe ao pai.");
  });

  test("resolves hyphenation across pages", () => {
    const paragraphs = reflowPages([
      lines(["uma palavra divi-"]),
      lines(["dida entre páginas, e um guarda-"]),
      lines(["-chuva também."]),
    ]);

    expect(paragraphTexts(paragraphs)).toEqual([
      "uma palavra dividida entre páginas, e um guarda-chuva também.",
    ]);
  });

  test("keeps the hyphen of compound words before uppercase continuations", () => {
    expect(reflowBrokenLine("Ele leu o Anti-", "Édipo inteiro.")).toBe(
      "Ele leu o Anti- Édipo inteiro.",
    );
  });
});
