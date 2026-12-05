import { describe, expect, test } from "vitest";
import type { ProcessedPdf } from "@/lib/pdf/process-pdf";
import {
  findNextQueuedItem,
  type ImportItem,
  type ImportState,
  importReducer,
  initialImportState,
} from "./import-state";

function queuedItem(id: string): ImportItem {
  return { id, file: new File(["%PDF"], `${id}.pdf`), status: "queued" };
}

function stateWith(...items: ImportItem[]): ImportState {
  return importReducer(initialImportState, { type: "files-added", items });
}

const processedPdf: ProcessedPdf = {
  book: { title: "Livro", author: null, pageCount: 3, fileName: "a.pdf", fileSize: 4, coverImage: null },
  content: { chapters: [] },
};

describe("importReducer", () => {
  test("appends added files after the existing ones", () => {
    const state = importReducer(stateWith(queuedItem("a")), {
      type: "files-added",
      items: [queuedItem("b")],
    });

    expect(state.items.map((item) => item.id)).toEqual(["a", "b"]);
  });

  test("moves a file through processing to imported", () => {
    let state = stateWith(queuedItem("a"));
    state = importReducer(state, { type: "processing-started", id: "a" });
    expect(state.items[0]).toMatchObject({ status: "processing", progress: null });

    state = importReducer(state, {
      type: "progressed",
      id: "a",
      progress: { processedPages: 1, totalPages: 3 },
    });
    expect(state.items[0]).toMatchObject({ progress: { processedPages: 1, totalPages: 3 } });

    state = importReducer(state, { type: "saving-started", id: "a" });
    state = importReducer(state, {
      type: "imported",
      id: "a",
      summary: { bookId: "book-1", pageCount: 3, chapterCount: 2 },
    });
    expect(state.items[0]).toEqual({
      id: "a",
      file: expect.any(File),
      status: "imported",
      summary: { bookId: "book-1", pageCount: 3, chapterCount: 2 },
    });
  });

  test("keeps the processed PDF while waiting for confirmation", () => {
    const state = importReducer(stateWith(queuedItem("a")), {
      type: "confirmation-required",
      id: "a",
      processedPdf,
    });

    expect(state.items[0]).toMatchObject({ status: "awaiting-confirmation", processedPdf });
  });

  test("ignores progress for files that are no longer processing", () => {
    const state = stateWith(queuedItem("a"));

    expect(
      importReducer(state, { type: "progressed", id: "a", progress: { processedPages: 1, totalPages: 2 } }),
    ).toEqual(state);
  });

  test("records failures and removes dismissed files", () => {
    let state = stateWith(queuedItem("a"), queuedItem("b"));
    state = importReducer(state, { type: "failed", id: "a", failure: "invalid-pdf" });
    expect(state.items[0]).toMatchObject({ status: "failed", failure: "invalid-pdf" });

    state = importReducer(state, { type: "dismissed", id: "a" });
    expect(state.items.map((item) => item.id)).toEqual(["b"]);
  });
});

describe("findNextQueuedItem", () => {
  test("returns the first queued file", () => {
    expect(findNextQueuedItem(stateWith(queuedItem("a"), queuedItem("b")))?.id).toBe("a");
  });

  test("waits while another file is processing", () => {
    const state = importReducer(stateWith(queuedItem("a"), queuedItem("b")), {
      type: "processing-started",
      id: "a",
    });

    expect(findNextQueuedItem(state)).toBeUndefined();
  });

  test("returns nothing when no file is queued", () => {
    expect(findNextQueuedItem(initialImportState)).toBeUndefined();
  });
});
