// @vitest-environment node
import type { PDFDocumentProxy } from "pdfjs-dist";
import { describe, expect, test } from "vitest";
import { readOutline } from "./outline";
import { createTestPdf, openTestPdf } from "./test-pdf";

const pages = [[{ text: "Um", y: 700 }], [{ text: "Dois", y: 700 }], [{ text: "Três", y: 700 }]];

describe("readOutline", () => {
  test("resolves outline entries to page numbers", async () => {
    const { pdfDocument, close } = await openTestPdf(
      createTestPdf({
        pages,
        outline: [
          { title: "  Prefácio  ", pageNumber: 1 },
          { title: "Carta III", pageNumber: 3 },
        ],
      }),
    );

    await expect(readOutline(pdfDocument)).resolves.toEqual([
      { title: "Prefácio", pageNumber: 1 },
      { title: "Carta III", pageNumber: 3 },
    ]);
    await close();
  });

  test("returns an empty outline when the PDF has none", async () => {
    const { pdfDocument, close } = await openTestPdf(createTestPdf({ pages }));

    await expect(readOutline(pdfDocument)).resolves.toEqual([]);
    await close();
  });

  test("skips entries whose destination cannot be resolved", async () => {
    const pdfDocument = {
      getOutline: async () => [
        { title: "Sem destino", dest: null },
        { title: "Destino nomeado ausente", dest: "missing" },
        { title: "Página quebrada", dest: [{ num: 99, gen: 0 }] },
        { title: "Índice direto", dest: [4] },
      ],
      getDestination: async () => null,
      getPageIndex: async () => {
        throw new Error("Invalid page reference");
      },
    } as unknown as PDFDocumentProxy;

    await expect(readOutline(pdfDocument)).resolves.toEqual([
      { title: "Índice direto", pageNumber: 5 },
    ]);
  });
});
