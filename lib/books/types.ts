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
