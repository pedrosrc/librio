"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { addBook } from "@/lib/books/book-repository";
import {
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

const UNFINISHED_STATUSES = new Set<ImportItem["status"]>([
  "queued",
  "processing",
  "awaiting-confirmation",
  "saving",
]);

/**
 * Runs PDF imports one at a time. The queue is driven from `addFiles` rather than
 * from an effect, so a file is never processed twice when React re-runs effects.
 */
export function usePdfImportQueue() {
  const [state, dispatch] = useReducer(importReducer, initialImportState);
  const [persistenceStatus, setPersistenceStatus] = useState<PersistenceStatus | null>(null);
  const hasRequestedPersistence = useRef(false);
  const pendingItems = useRef<ImportItem[]>([]);
  const isProcessingQueue = useRef(false);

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

  const processQueue = useCallback(async () => {
    if (isProcessingQueue.current) return;

    isProcessingQueue.current = true;
    try {
      for (let item = pendingItems.current.shift(); item; item = pendingItems.current.shift()) {
        await importItem(item);
      }
    } finally {
      isProcessingQueue.current = false;
    }
  }, [importItem]);

  const addFiles = useCallback((files: File[]) => {
    if (files.length === 0) return;

    // Browsers weigh user gestures when granting persistence, so ask while handling the drop or selection.
    if (!hasRequestedPersistence.current) {
      hasRequestedPersistence.current = true;
      void requestPersistentStorage().then(setPersistenceStatus);
    }

    const items = files.map((file): ImportItem => {
      const problem = findPdfFileProblem(file);
      const id = crypto.randomUUID();

      return problem
        ? { id, file, status: "failed", failure: problem }
        : { id, file, status: "queued" };
    });

    dispatch({ type: "files-added", items });
    pendingItems.current.push(...items.filter((item) => item.status === "queued"));
    void processQueue();
  }, [processQueue]);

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

  const hasUnfinishedImports = state.items.some((item) => UNFINISHED_STATUSES.has(item.status));
  useWarnBeforeUnload(hasUnfinishedImports);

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

/** Reloading or closing the tab would drop the queue, so ask the browser to confirm first. */
function useWarnBeforeUnload(shouldWarn: boolean) {
  useEffect(() => {
    if (!shouldWarn) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [shouldWarn]);
}
