import type { ExtractionProgress } from "@/lib/pdf/extract-book-content";
import type { PdfProcessingFailure } from "@/lib/pdf/pdf-processing-error";
import type { ProcessedPdf } from "@/lib/pdf/process-pdf";
import type { PdfFileProblem } from "./validate-pdf-file";

export type ImportFailure = PdfFileProblem | PdfProcessingFailure | "storage-full";

export type ImportedBookSummary = {
  bookId: string;
  pageCount: number;
  chapterCount: number;
};

type ImportItemBase = {
  id: string;
  file: File;
};

export type ImportItem = ImportItemBase &
  (
    | { status: "queued" }
    | { status: "processing"; progress: ExtractionProgress | null }
    | { status: "awaiting-confirmation"; processedPdf: ProcessedPdf }
    | { status: "saving" }
    | { status: "imported"; summary: ImportedBookSummary }
    | { status: "failed"; failure: ImportFailure }
  );

export type ImportState = {
  items: ImportItem[];
};

export type ImportAction =
  | { type: "files-added"; items: ImportItem[] }
  | { type: "processing-started"; id: string }
  | { type: "progressed"; id: string; progress: ExtractionProgress }
  | { type: "confirmation-required"; id: string; processedPdf: ProcessedPdf }
  | { type: "saving-started"; id: string }
  | { type: "imported"; id: string; summary: ImportedBookSummary }
  | { type: "failed"; id: string; failure: ImportFailure }
  | { type: "dismissed"; id: string };

export const initialImportState: ImportState = { items: [] };

export function importReducer(state: ImportState, action: ImportAction): ImportState {
  switch (action.type) {
    case "files-added":
      return { items: [...state.items, ...action.items] };
    case "dismissed":
      return { items: state.items.filter((item) => item.id !== action.id) };
    case "processing-started":
      return replaceItem(state, action.id, (item) =>
        item.status === "queued" ? { ...item, status: "processing", progress: null } : item,
      );
    case "progressed":
      return replaceItem(state, action.id, (item) =>
        item.status === "processing" ? { ...item, progress: action.progress } : item,
      );
    case "confirmation-required":
      return replaceItem(state, action.id, (item) => ({
        id: item.id,
        file: item.file,
        status: "awaiting-confirmation",
        processedPdf: action.processedPdf,
      }));
    case "saving-started":
      return replaceItem(state, action.id, (item) => ({
        id: item.id,
        file: item.file,
        status: "saving",
      }));
    case "imported":
      return replaceItem(state, action.id, (item) => ({
        id: item.id,
        file: item.file,
        status: "imported",
        summary: action.summary,
      }));
    case "failed":
      return replaceItem(state, action.id, (item) => ({
        id: item.id,
        file: item.file,
        status: "failed",
        failure: action.failure,
      }));
  }
}

/** The next queued file, unless another file is still being processed. */
export function findNextQueuedItem(state: ImportState): ImportItem | undefined {
  if (state.items.some((item) => item.status === "processing")) return undefined;

  return state.items.find((item) => item.status === "queued");
}

function replaceItem(
  state: ImportState,
  id: string,
  update: (item: ImportItem) => ImportItem,
): ImportState {
  return {
    items: state.items.map((item) => (item.id === id ? update(item) : item)),
  };
}
