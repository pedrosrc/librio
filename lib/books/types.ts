import type { Chapter } from "@/lib/text-reflow/types";

export type Book = {
  id: string;
  title: string;
  author: string | null;
  pageCount: number;
  fileName: string;
  fileSize: number;
  coverImage: Blob | null;
  importedAt: number;
};

export type NewBook = Omit<Book, "id" | "importedAt">;

/** The reflowed text of a book. A book without a text layer has no chapters. */
export type BookContent = {
  chapters: Chapter[];
};
