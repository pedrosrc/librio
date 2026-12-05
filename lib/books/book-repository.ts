import { getDatabase, keysOfBook } from "@/lib/storage/database";
import type { Book, BookContent, NewBook } from "./types";

const BOOK_STORES = ["books", "bookFiles", "bookContents"] as const;
/** Everything kept about a book, including what reading it produced. */
const BOOK_DATA_STORES = [...BOOK_STORES, "readingProgress"] as const;
/** What reading a book produced that is kept as several records, keyed by `[bookId, …]`. */
const BOOK_KEYED_DATA_STORES = ["bookmarks", "highlights"] as const;

export async function addBook(
  newBook: NewBook,
  file: Blob,
  content: BookContent,
): Promise<Book> {
  const book: Book = {
    ...newBook,
    id: crypto.randomUUID(),
    importedAt: Date.now(),
  };

  const database = await getDatabase();
  const transaction = database.transaction(BOOK_STORES, "readwrite");
  await Promise.all([
    transaction.objectStore("books").add(book),
    transaction.objectStore("bookFiles").add({ bookId: book.id, file }),
    transaction.objectStore("bookContents").add({ ...content, bookId: book.id }),
    transaction.done,
  ]);

  return book;
}

export async function listBooks(): Promise<Book[]> {
  const database = await getDatabase();
  const books = await database.getAllFromIndex("books", "importedAt");

  return books.reverse();
}

export async function getBook(bookId: string): Promise<Book | undefined> {
  const database = await getDatabase();

  return database.get("books", bookId);
}

export async function getBookFile(bookId: string): Promise<Blob | undefined> {
  const database = await getDatabase();
  const bookFileRecord = await database.get("bookFiles", bookId);

  return bookFileRecord?.file;
}

export async function getBookContent(
  bookId: string,
): Promise<BookContent | undefined> {
  const database = await getDatabase();
  const contentRecord = await database.get("bookContents", bookId);
  if (!contentRecord) return undefined;

  return { chapters: contentRecord.chapters };
}

export async function deleteBook(bookId: string): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction(
    [...BOOK_DATA_STORES, ...BOOK_KEYED_DATA_STORES],
    "readwrite",
  );
  await Promise.all([
    ...BOOK_DATA_STORES.map((storeName) =>
      transaction.objectStore(storeName).delete(bookId),
    ),
    ...BOOK_KEYED_DATA_STORES.map((storeName) =>
      transaction.objectStore(storeName).delete(keysOfBook(bookId)),
    ),
    transaction.done,
  ]);
}
