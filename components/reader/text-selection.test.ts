import { beforeEach, describe, expect, test } from "vitest";
import { selectionToTextRange } from "./text-selection";

let chapterText: HTMLElement;

beforeEach(() => {
  document.body.innerHTML = `
    <article>
      <header><h1>Carta I</h1></header>
      <p data-paragraph-index="1">Ninguém pode <mark>aconselhá-lo</mark> nem ajudá-lo.</p>
      <p data-paragraph-index="2">Volte-se para si mesmo.</p>
    </article>
    <footer>Rodapé</footer>
  `;
  chapterText = document.querySelector("article") as HTMLElement;
});

function select(startNode: Node, startOffset: number, endNode: Node, endOffset: number) {
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  const selection = window.getSelection() as Selection;
  selection.removeAllRanges();
  selection.addRange(range);

  return selection;
}

const paragraph = (paragraphIndex: number) =>
  document.querySelector(`[data-paragraph-index="${paragraphIndex}"]`) as HTMLElement;

describe("selectionToTextRange", () => {
  test("counts offsets in the paragraph's whole text, across highlighted runs", () => {
    const highlighted = paragraph(1).querySelector("mark")?.firstChild as Node;
    const after = paragraph(1).lastChild as Node;

    expect(selectionToTextRange(chapterText, select(highlighted, 3, after, 4))).toEqual({
      start: { paragraphIndex: 1, offset: 16 },
      end: { paragraphIndex: 1, offset: 29 },
    });
  });

  test("covers a passage that spans paragraphs", () => {
    expect(
      selectionToTextRange(chapterText, select(paragraph(1).firstChild as Node, 0, paragraph(2).firstChild as Node, 8)),
    ).toEqual({
      start: { paragraphIndex: 1, offset: 0 },
      end: { paragraphIndex: 2, offset: 8 },
    });
  });

  test("moves ends outside the paragraphs to the nearest text", () => {
    const title = chapterText.querySelector("h1")?.firstChild as Node;

    expect(selectionToTextRange(chapterText, select(title, 2, chapterText, chapterText.childNodes.length))).toEqual({
      start: { paragraphIndex: 1, offset: 0 },
      end: { paragraphIndex: 2, offset: 23 },
    });
  });

  test("ignores empty selections and selections outside the chapter text", () => {
    const text = paragraph(2).firstChild as Node;
    const footer = document.querySelector("footer")?.firstChild as Node;

    expect(selectionToTextRange(chapterText, select(text, 3, text, 3))).toBeNull();
    expect(selectionToTextRange(chapterText, select(text, 3, footer, 2))).toBeNull();
    expect(selectionToTextRange(chapterText, null)).toBeNull();
  });

  test("ignores a selection of the chapter title alone", () => {
    const title = chapterText.querySelector("h1")?.firstChild as Node;

    expect(selectionToTextRange(chapterText, select(title, 0, title, 5))).toBeNull();
  });
});
