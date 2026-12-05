"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { addBook } from "@/lib/books/book-repository";
import {
  findNextQueuedItem,
  type ImportFailure,
  type ImportItem,
  importReducer,
  initialImportState,
} from "@/lib/import/import-state";
import { findPdfFileProblem } from "@/lib/import/validate-pdf-file";
import { toPdfProcessingError } from "@/lib/pdf/pdf-processing-error";
import type { ProcessedPdf } from "@/lib/pdf/process-pdf";
import {
  hasStorageRoomFor,
  type PersistenceStatus,
  requestPersistentStorage,
} from "@/lib/storage/storage-persistence";

export function usePdfImport() {
  const [state, dispatch] = useReducer(importReducer, initialImportState);
  const [persistenceStatus, setPersistenceStatus] = useState<PersistenceStatus | null>(null);
  const hasRequestedPersistence = useRef(false);

  const saveImportedBook = useCallback(
    async (item: ImportItem, processedPdf: ProcessedPdf) => {
      try {
        const book = await addBook(processedPdf.book, item.file, processedPdf.content);
        dispatch({
          type: "imported",
          id: item.id,
          summary: {
            bookId: book.id,
            pageCount: book.pageCount,
            chapterCount: processedPdf.content.chapters.length,
          },
        });
      } catch (error) {
        dispatch({ type: "failed", id: item.id, failure: toImportFailure(error) });
      }
    },
    [],
  );

  const importItem = useCallback(
    async (item: ImportItem) => {
      dispatch({ type: "processing-started", id: item.id });

      try {
        if (!(await hasStorageRoomFor(item.file.size))) {
          dispatch({ type: "failed", id: item.id, failure: "storage-full" });
          return;
        }

        const { processPdf } = await import("@/lib/pdf/process-pdf");
        const processedPdf = await processPdf(item.file, {
          onProgress: (progress) => dispatch({ type: "progressed", id: item.id, progress }),
        });

        if (processedPdf.content.chapters.length === 0) {
          dispatch({ type: "confirmation-required", id: item.id, processedPdf });
          return;
        }

        dispatch({ type: "saving-started", id: item.id });
        await saveImportedBook(item, processedPdf);
      } catch (error) {
        dispatch({ type: "failed", id: item.id, failure: toImportFailure(error) });
      }
    },
    [saveImportedBook],
  );

  const nextQueuedItem = findNextQueuedItem(state);
  useEffect(() => {
    if (nextQueuedItem) void importItem(nextQueuedItem);
  }, [nextQueuedItem, importItem]);

  const addFiles = useCallback((files: File[]) => {
    if (files.length === 0) return;

    // Browsers weigh user gestures when granting persistence, so ask while handling the drop or selection.
    if (!hasRequestedPersistence.current) {
      hasRequestedPersistence.current = true;
      void requestPersistentStorage().then(setPersistenceStatus);
    }

    dispatch({
      type: "files-added",
      items: files.map((file): ImportItem => {
        const problem = findPdfFileProblem(file);
        const id = crypto.randomUUID();

        return problem
          ? { id, file, status: "failed", failure: problem }
          : { id, file, status: "queued" };
      }),
    });
  }, []);

  const confirmOriginalOnlyImport = useCallback(
    (item: ImportItem) => {
      if (item.status !== "awaiting-confirmation") return;

      dispatch({ type: "saving-started", id: item.id });
      void saveImportedBook(item, item.processedPdf);
    },
    [saveImportedBook],
  );

  const dismissItem = useCallback((itemId: string) => {
    dispatch({ type: "dismissed", id: itemId });
  }, []);

  return {
    items: state.items,
    persistenceStatus,
    addFiles,
    confirmOriginalOnlyImport,
    dismissItem,
  };
}

function toImportFailure(error: unknown): ImportFailure {
  if (error instanceof DOMException && error.name === "QuotaExceededError") {
    return "storage-full";
  }

  return toPdfProcessingError(error).failure;
}
