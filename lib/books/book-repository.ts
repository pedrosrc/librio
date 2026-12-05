import { getDatabase } from "@/lib/storage/database";
import type { Book, NewBook } from "./types";

export async function addBook(newBook: NewBook, file: Blob): Promise<Book> {
  const book: Book = {
    ...newBook,
    id: crypto.randomUUID(),
    importedAt: Date.now(),
  };

  const database = await getDatabase();
  const transaction = database.transaction(["books", "bookFiles"], "readwrite");
  await Promise.all([
    transaction.objectStore("books").add(book),
    transaction.objectStore("bookFiles").add({ bookId: book.id, file }),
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

export async function deleteBook(bookId: string): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction(["books", "bookFiles"], "readwrite");
  await Promise.all([
    transaction.objectStore("books").delete(bookId),
    transaction.objectStore("bookFiles").delete(bookId),
    transaction.done,
  ]);
}
