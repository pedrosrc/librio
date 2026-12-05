import { getDatabase } from "@/lib/storage/database";
import type { ReadingPosition, ReadingProgress } from "./types";

export async function getReadingProgress(bookId: string): Promise<ReadingProgress | undefined> {
  const database = await getDatabase();

  return database.get("readingProgress", bookId);
}

export async function saveReadingProgress(
  bookId: string,
  position: ReadingPosition,
): Promise<ReadingProgress> {
  const progress: ReadingProgress = { ...position, bookId, updatedAt: Date.now() };
  const database = await getDatabase();
  await database.put("readingProgress", progress);

  return progress;
}
