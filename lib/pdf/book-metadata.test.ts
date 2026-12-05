import { describe, expect, test } from "vitest";
import { resolveBookMetadata, titleFromFileName } from "./book-metadata";

describe("resolveBookMetadata", () => {
  test("uses title and author from the PDF info", () => {
    expect(
      resolveBookMetadata(
        { Title: " Cartas a um  Jovem Poeta ", Author: "Rainer Maria Rilke" },
        "arquivo.pdf",
      ),
    ).toEqual({ title: "Cartas a um Jovem Poeta", author: "Rainer Maria Rilke" });
  });

  test.each([
    ["missing", {}],
    ["empty", { Title: "   " }],
    ["a placeholder", { Title: "Untitled" }],
    ["a file name", { Title: "Microsoft Word - rascunho_final.docx" }],
    ["not a string", { Title: 42 }],
  ])("falls back to the file name when the title is %s", (_reason, info) => {
    expect(resolveBookMetadata(info, "a_poetica-do_espaco.pdf")).toEqual({
      title: "A poetica do espaco",
      author: null,
    });
  });

  test("ignores info that is not an object", () => {
    expect(resolveBookMetadata(null, "livro.pdf")).toEqual({ title: "Livro", author: null });
  });
});

describe("titleFromFileName", () => {
  test("names untitled files when nothing is left after cleanup", () => {
    expect(titleFromFileName("___.pdf")).toBe("Volume sem título");
  });
});
