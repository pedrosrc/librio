import { getDatabase, keysOfBook } from "@/lib/storage/database";
import type { Bookmark } from "./types";

/** The bookmarks of a book, in page order. */
export async function listBookmarks(bookId: string): Promise<Bookmark[]> {
  const database = await getDatabase();

  return database.getAll("bookmarks", keysOfBook(bookId));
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
