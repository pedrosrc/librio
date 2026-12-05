import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import type { Book, BookContent } from "@/lib/books/types";
import type { Bookmark, Highlight, ReadingProgress } from "@/lib/reading/types";

const DATABASE_NAME = "librio";
const DATABASE_VERSION = 5;

type BookFileRecord = {
  bookId: string;
  file: Blob;
};

type BookContentRecord = BookContent & {
  bookId: string;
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
  bookContents: {
    key: string;
    value: BookContentRecord;
  };
  readingProgress: {
    key: string;
    value: ReadingProgress;
  };
  /** Keyed by book and page, so a book's bookmarks are one key range, in page order. */
  bookmarks: {
    key: [string, number];
    value: Bookmark;
  };
  /** Keyed by book and highlight, so a book's highlights are one key range. */
  highlights: {
    key: [string, string];
    value: Highlight;
  };
}

/**
 * Every key of a book in the stores keyed by `[bookId, …]`. Arrays sort after numbers and
 * strings, so `[bookId, []]` comes after any key of the book.
 */
export function keysOfBook(bookId: string): IDBKeyRange {
  return IDBKeyRange.bound([bookId], [bookId, []]);
}

export type LibrioDatabase = IDBPDatabase<LibrioDatabaseSchema>;

let databasePromise: Promise<LibrioDatabase> | null = null;

export function getDatabase(): Promise<LibrioDatabase> {
  databasePromise ??= openLibrioDatabase();

  return databasePromise;
}

function openLibrioDatabase(): Promise<LibrioDatabase> {
  const openingPromise: Promise<LibrioDatabase> = openDB<LibrioDatabaseSchema>(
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
        if (oldVersion < 2) {
          database.createObjectStore("bookContents", { keyPath: "bookId" });
        }
        if (oldVersion < 3) {
          database.createObjectStore("readingProgress", { keyPath: "bookId" });
        }
        if (oldVersion < 4) {
          database.createObjectStore("bookmarks", { keyPath: ["bookId", "pageNumber"] });
        }
        if (oldVersion < 5) {
          database.createObjectStore("highlights", { keyPath: ["bookId", "id"] });
        }
      },
      blocking() {
        // Another tab needs a newer schema: release this connection so it can upgrade.
        openingPromise.then((database) => database.close());
        forgetConnection(openingPromise);
      },
      terminated() {
        // The browser closed the connection abnormally (e.g. site data cleared, iOS resuming from background).
        forgetConnection(openingPromise);
      },
    },
  ).catch((error: unknown) => {
    forgetConnection(openingPromise);
    throw error;
  });

  return openingPromise;
}

function forgetConnection(connectionPromise: Promise<LibrioDatabase>) {
  if (databasePromise === connectionPromise) {
    databasePromise = null;
  }
}
