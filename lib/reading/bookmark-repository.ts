import { getDatabase } from "@/lib/storage/database";
import type { Bookmark } from "./types";

/** The keys of every bookmark of a book, which are `[bookId, pageNumber]`. */
export function bookmarksOfBook(bookId: string): IDBKeyRange {
  return IDBKeyRange.bound([bookId, -Infinity], [bookId, Infinity]);
}

/** The bookmarks of a book, in page order. */
export async function listBookmarks(bookId: string): Promise<Bookmark[]> {
  const database = await getDatabase();

  return database.getAll("bookmarks", bookmarksOfBook(bookId));
}

export async function addBookmark(bookId: string, pageNumber: number): Promise<Bookmark> {
  const bookmark: Bookmark = { bookId, pageNumber, createdAt: Date.now() };
  const database = await getDatabase();
  await database.put("bookmarks", bookmark);

  return bookmark;
}

export async function removeBookmark(bookId: string, pageNumber: number): Promise<void> {
  const database = await getDatabase();
  await database.delete("bookmarks", [bookId, pageNumber]);
}
