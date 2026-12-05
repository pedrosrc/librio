// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import { extractBookContent } from "./extract-book-content";
import { createTestPdf, openTestPdf } from "./test-pdf";

async function extractFromTestPdf(options: Parameters<typeof createTestPdf>[0]) {
  const { pdfDocument, close } = await openTestPdf(createTestPdf(options));
  const onProgress = vi.fn();

  try {
    const content = await extractBookContent(pdfDocument, {
      fallbackTitle: "Cartas a um Jovem Poeta",
      onProgress,
    });
    return { content, onProgress };
  } finally {
    await close();
  }
}

const firstLetter = [
  { text: "Paris, 17 de fevereiro de 1903.", y: 700 },
  { text: "Meu caro senhor, sua carta só me alcançou há poucos dias.", y: 684 },
  { text: "Quero agradecer a grande e amável confiança.", y: 668 },
];
const secondLetter = [
  { text: "Viareggio, 5 de abril de 1903.", y: 700 },
  { text: "O senhor precisa me perdoar por só hoje responder.", y: 684 },
  { text: "Escrevo com gratidão a sua carta de fevereiro.", y: 668 },
];

describe("extractBookContent", () => {
  test("splits the text into chapters using the PDF outline", async () => {
    const { content } = await extractFromTestPdf({
      pages: [firstLetter, secondLetter],
      outline: [
        { title: "Carta I", pageNumber: 1 },
        { title: "Carta II", pageNumber: 2 },
      ],
    });

    expect(content.chapters.map((chapter) => chapter.title)).toEqual(["Carta I", "Carta II"]);
    expect(content.chapters[1].paragraphs).toEqual([
      {
        text: "Viareggio, 5 de abril de 1903. O senhor precisa me perdoar por só hoje responder. Escrevo com gratidão a sua carta de fevereiro.",
        pageNumber: 2,
        fontSize: 12,
      },
    ]);
  });

  test("detects chapter headings when the PDF has no outline", async () => {
    const { content } = await extractFromTestPdf({
      pages: [
        [{ text: "Carta I", y: 740, fontSize: 24 }, ...firstLetter],
        [{ text: "Carta II", y: 740, fontSize: 24 }, ...secondLetter],
      ],
    });

    expect(content.chapters.map((chapter) => chapter.title)).toEqual(["Carta I", "Carta II"]);
  });

  test("detects chapter headings when the outline only names the book", async () => {
    const { content } = await extractFromTestPdf({
      pages: [
        [{ text: "Carta I", y: 740, fontSize: 24 }, ...firstLetter],
        [{ text: "Carta II", y: 740, fontSize: 24 }, ...secondLetter],
      ],
      outline: [{ title: "Cartas a um Jovem Poeta", pageNumber: 1 }],
    });

    expect(content.chapters.map((chapter) => chapter.title)).toEqual(["Carta I", "Carta II"]);
  });

  test("uses the book title for a single chapter when no structure is found", async () => {
    const { content } = await extractFromTestPdf({ pages: [firstLetter] });

    expect(content.chapters.map((chapter) => chapter.title)).toEqual([
      "Cartas a um Jovem Poeta",
    ]);
  });

  test("reports progress after each page", async () => {
    const { onProgress } = await extractFromTestPdf({
      pages: [firstLetter, secondLetter, firstLetter],
    });

    expect(onProgress.mock.calls.map(([progress]) => progress)).toEqual([
      { processedPages: 1, totalPages: 3 },
      { processedPages: 2, totalPages: 3 },
      { processedPages: 3, totalPages: 3 },
    ]);
  });

  test("returns no chapters for a PDF without selectable text", async () => {
    const { content } = await extractFromTestPdf({
      pages: [[], [{ text: "12", y: 40 }], []],
    });

    expect(content).toEqual({ chapters: [] });
  });
});
