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
        { title: "Outro índice direto", dest: [7] },
      ],
      getDestination: async () => null,
      getPageIndex: async () => {
        throw new Error("Invalid page reference");
      },
    } as unknown as PDFDocumentProxy;

    await expect(readOutline(pdfDocument)).resolves.toEqual([
      { title: "Índice direto", pageNumber: 5 },
      { title: "Outro índice direto", pageNumber: 8 },
    ]);
  });

  test("uses the chapters nested under a lone book-title entry", async () => {
    const { pdfDocument, close } = await openTestPdf(
      createTestPdf({
        pages,
        outline: [
          {
            title: "Cartas a um Jovem Poeta",
            pageNumber: 1,
            children: [
              { title: "Carta I", pageNumber: 1 },
              { title: "Carta II", pageNumber: 2 },
              { title: "Carta III", pageNumber: 3 },
            ],
          },
        ],
      }),
    );

    await expect(readOutline(pdfDocument)).resolves.toEqual([
      { title: "Carta I", pageNumber: 1 },
      { title: "Carta II", pageNumber: 2 },
      { title: "Carta III", pageNumber: 3 },
    ]);
    await close();
  });

  test("skips several nested wrapper levels", async () => {
    const { pdfDocument, close } = await openTestPdf(
      createTestPdf({
        pages,
        outline: [
          {
            title: "Obra completa",
            pageNumber: 1,
            children: [
              {
                title: "Volume único",
                pageNumber: 1,
                children: [
                  { title: "Capítulo 1", pageNumber: 1 },
                  { title: "Capítulo 2", pageNumber: 3 },
                ],
              },
            ],
          },
        ],
      }),
    );

    await expect(readOutline(pdfDocument)).resolves.toEqual([
      { title: "Capítulo 1", pageNumber: 1 },
      { title: "Capítulo 2", pageNumber: 3 },
    ]);
    await close();
  });

  test("keeps several top-level entries even when they have children", async () => {
    const { pdfDocument, close } = await openTestPdf(
      createTestPdf({
        pages,
        outline: [
          { title: "Parte I", pageNumber: 1, children: [{ title: "Capítulo 1", pageNumber: 1 }] },
          { title: "Parte II", pageNumber: 3, children: [{ title: "Capítulo 2", pageNumber: 3 }] },
        ],
      }),
    );

    await expect(readOutline(pdfDocument)).resolves.toEqual([
      { title: "Parte I", pageNumber: 1 },
      { title: "Parte II", pageNumber: 3 },
    ]);
    await close();
  });

  test("ignores an outline with a single entry", async () => {
    const { pdfDocument, close } = await openTestPdf(
      createTestPdf({ pages, outline: [{ title: "Cartas a um Jovem Poeta", pageNumber: 1 }] }),
    );

    await expect(readOutline(pdfDocument)).resolves.toEqual([]);
    await close();
  });

  test("ignores an outline left with a single resolvable entry", async () => {
    const pdfDocument = {
      getOutline: async () => [
        { title: "Quebrada", dest: null, items: [] },
        { title: "Única válida", dest: [0], items: [] },
      ],
      getDestination: async () => null,
      getPageIndex: async () => 0,
    } as unknown as PDFDocumentProxy;

    await expect(readOutline(pdfDocument)).resolves.toEqual([]);
  });
});
