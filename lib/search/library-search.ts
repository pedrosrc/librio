import { getBookContent, listBooks } from "@/lib/books/book-repository";
import type { Book, BookContent } from "@/lib/books/types";
import { type Excerpt, excerptAround, findMatches, foldText, includesQuery } from "./text-search";

/** Passages listed per book; the rest are only counted. */
export const PASSAGES_SHOWN_PER_BOOK = 50;
/** Shorter queries would match nearly every paragraph. */
export const MINIMUM_QUERY_LENGTH = 2;

/** A paragraph of a book where the query occurs. */
export type PassageMatch = {
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  pageNumber: number;
  excerpt: Excerpt;
};

export type BookSearchResult = {
  book: Book;
  /** Whether the query occurs in the title or the author. */
  matchesBook: boolean;
  /** The first passages where the query occurs, in reading order. */
  passages: PassageMatch[];
  /** All the passages where the query occurs, including those not listed. */
  passageCount: number;
};

/** Where a folded query occurs in a book: its title or author, and the paragraphs of its text. */
export function searchBook(book: Book, content: BookContent | undefined, foldedQuery: string): BookSearchResult {
  const passages: PassageMatch[] = [];
  let passageCount = 0;

  for (const [chapterIndex, chapter] of (content?.chapters ?? []).entries()) {
    for (const [paragraphIndex, paragraph] of chapter.paragraphs.entries()) {
      const matches = findMatches(foldText(paragraph.text), foldedQuery);
      if (matches.length === 0) continue;

      passageCount++;
      if (passages.length < PASSAGES_SHOWN_PER_BOOK) {
        passages.push({
          chapterIndex,
          chapterTitle: chapter.title,
          paragraphIndex,
          pageNumber: paragraph.pageNumber,
          excerpt: excerptAround(paragraph.text, matches),
        });
      }
    }
  }

  return {
    book,
    matchesBook: includesQuery(book.title, foldedQuery) || includesQuery(book.author ?? "", foldedQuery),
    passages,
    passageCount,
  };
}

/**
 * Searches the books of the library one at a time, most recent first, yielding those where the
 * query occurs. The browser gets a turn between books, so the page stays responsive.
 */
export async function* searchLibrary(foldedQuery: string): AsyncGenerator<BookSearchResult> {
  const books = await listBooks();

  for (const book of books) {
    const result = searchBook(book, await getBookContent(book.id), foldedQuery);
    if (result.matchesBook || result.passageCount > 0) yield result;

    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
