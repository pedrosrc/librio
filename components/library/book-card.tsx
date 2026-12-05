import Link from "next/link";
import type { Book } from "@/lib/books/types";
import { BookCover } from "./book-cover";

export function BookCard({ book }: { book: Book }) {
  return (
    <Link
      href={`/books/${book.id}`}
      className="group block space-y-3 rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <BookCover coverImage={book.coverImage} title={book.title} author={book.author} />
      <div className="space-y-0.5">
        <h3 className="line-clamp-2 font-serif text-title-md text-on-surface transition-colors duration-150 group-hover:text-primary">
          {book.title}
        </h3>
        {book.author && (
          <p className="truncate text-body-sm text-on-surface-muted">{book.author}</p>
        )}
        <p className="font-mono text-mono-sm text-on-surface-muted">
          {book.pageCount} {book.pageCount === 1 ? "página" : "páginas"}
        </p>
      </div>
    </Link>
  );
}
