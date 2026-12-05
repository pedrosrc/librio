import { describe, expect, test } from "vitest";
import type { Chapter, Paragraph } from "@/lib/text-reflow/types";
import { toChapterBlocks } from "./chapter-blocks";

const body = (text: string, pageNumber = 1): Paragraph => ({ text, pageNumber, fontSize: 11 });
const heading = (text: string, pageNumber = 1): Paragraph => ({ text, pageNumber, fontSize: 18 });

function chapter(title: string, paragraphs: Paragraph[]): Chapter {
  return { title, startPageNumber: 1, paragraphs };
}

describe("toChapterBlocks", () => {
  test("drops leading headings that repeat the chapter title", () => {
    const blocks = toChapterBlocks(
      chapter("Carta IV — Sobre a paciência", [
        heading("CARTA IV"),
        heading("Sobre a  paciência"),
        body("Você é tão jovem, está tão aquém de todo começar."),
      ]),
    );

    expect(blocks).toEqual([
      {
        kind: "paragraph",
        text: "Você é tão jovem, está tão aquém de todo começar.",
        pageNumber: 1,
        paragraphIndex: 2,
      },
    ]);
  });

  test("keeps larger paragraphs inside the chapter as subheadings", () => {
    const blocks = toChapterBlocks(
      chapter("Parte I", [
        body("Primeiro parágrafo, bem longo, que define o tamanho do corpo do texto."),
        heading("Uma seção"),
        body("Segundo parágrafo, também longo o bastante para ser o corpo.", 2),
      ]),
    );

    expect(blocks.map((block) => [block.kind, block.paragraphIndex])).toEqual([
      ["paragraph", 0],
      ["heading", 1],
      ["paragraph", 2],
    ]);
  });

  test("keeps a heading equal to the title once the chapter text has started", () => {
    const blocks = toChapterBlocks(
      chapter("Notas", [body("Texto de abertura do capítulo, longo o bastante."), heading("Notas")]),
    );

    expect(blocks.map((block) => block.kind)).toEqual(["paragraph", "heading"]);
  });
});
