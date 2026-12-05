import { getDatabase, keysOfBook } from "@/lib/storage/database";
import { compareHighlights } from "./highlights";
import type { Highlight } from "./types";

/** The highlights of a book, in reading order. */
export async function listHighlights(bookId: string): Promise<Highlight[]> {
  const database = await getDatabase();
  const highlights = await database.getAll("highlights", keysOfBook(bookId));

  return highlights.sort(compareHighlights);
}

/** Stores a highlight in place of the ones it was joined from, all or nothing. */
export async function saveHighlight(
  highlight: Highlight,
  replacedHighlights: Highlight[] = [],
): Promise<void> {
  const database = await getDatabase();
  const transaction = database.transaction("highlights", "readwrite");
  await Promise.all([
    ...replacedHighlights.map((replaced) => transaction.store.delete([replaced.bookId, replaced.id])),
    transaction.store.put(highlight),
    transaction.done,
  ]);
}

export async function removeHighlight(bookId: string, highlightId: string): Promise<void> {
  const database = await getDatabase();
  await database.delete("highlights", [bookId, highlightId]);
}
