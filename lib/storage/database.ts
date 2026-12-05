import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import type { Book } from "@/lib/books/types";

const DATABASE_NAME = "librio";
const DATABASE_VERSION = 1;

type BookFileRecord = {
  bookId: string;
  file: Blob;
};

export interface LibrioDatabaseSchema extends DBSchema {
  books: {
    key: string;
    value: Book;
    indexes: { importedAt: number };
  };
  bookFiles: {
    key: string;
    value: BookFileRecord;
  };
}

export type LibrioDatabase = IDBPDatabase<LibrioDatabaseSchema>;

let databasePromise: Promise<LibrioDatabase> | null = null;

export function getDatabase(): Promise<LibrioDatabase> {
  databasePromise ??= openDB<LibrioDatabaseSchema>(
    DATABASE_NAME,
    DATABASE_VERSION,
    {
      upgrade(database, oldVersion) {
        if (oldVersion < 1) {
          const bookStore = database.createObjectStore("books", {
            keyPath: "id",
          });
          bookStore.createIndex("importedAt", "importedAt");
          database.createObjectStore("bookFiles", { keyPath: "bookId" });
        }
      },
      blocking() {
        // Another tab needs a newer schema: release this connection so it can upgrade.
        databasePromise?.then((database) => database.close());
        databasePromise = null;
      },
    },
  );

  return databasePromise;
}
