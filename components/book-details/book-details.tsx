"use client";

import { ArrowLeft, BookOpen, FileText } from "lucide-react";
import Link from "next/link";
import { BookCover } from "@/components/library/book-cover";
import { buttonClassName } from "@/components/ui/button";
import type { Book, BookContent } from "@/lib/books/types";
import { BookColophon } from "./book-colophon";
import { BookDetailsLoading } from "./book-details-loading";
import { DeleteBookButton } from "./delete-book-button";
import { TableOfContents } from "./table-of-contents";
import { useBookDetails } from "./use-book-details";

export function BookDetails({ bookId }: { bookId: string }) {
  const bookDetails = useBookDetails(bookId);

  switch (bookDetails.status) {
    case "loading":
      return <BookDetailsLoading />;
    case "failed":
      return (
        <p role="alert" className="text-body-md text-error">
          Não foi possível abrir este livro neste navegador. Recarregue a página para tentar de
          novo.
        </p>
      );
    case "not-found":
      return <BookNotFound />;
    case "ready":
      return <BookOverview book={bookDetails.book} content={bookDetails.content} />;
  }
}

function BookOverview({ book, content }: { book: Book; content: BookContent }) {
  const chapterCount = content.chapters.length;

  return (
    <article className="mx-auto max-w-6xl space-y-16">
      <BackToLibraryLink />

      <div className="grid grid-cols-1 items-start gap-10 border-b border-outline pb-16 md:grid-cols-12">
        <div className="max-w-[280px] space-y-4 md:col-span-4">
          <BookCover coverImage={book.coverImage} title={book.title} author={book.author} />
          <BookColophon book={book} chapterCount={chapterCount} />
        </div>

        <div className="max-w-2xl space-y-8 md:col-span-8">
          <header className="space-y-2">
            <p className="text-label-sm uppercase tracking-widest text-on-surface-muted">
              Volume
              {chapterCount > 0 && ` · ${chapterCount} ${chapterCount === 1 ? "capítulo" : "capítulos"}`}
            </p>
            <h1 className="font-serif text-display-lg-mobile text-balance md:text-display-lg">
              {book.title}
            </h1>
            {book.author && (
              <p className="font-serif text-headline-sm text-on-surface-muted">{book.author}</p>
            )}
          </header>

          <div className="flex flex-wrap items-center gap-3">
            {chapterCount > 0 && (
              <Link href={`/books/${book.id}/read`} className={buttonClassName({ variant: "primary" })}>
                <BookOpen aria-hidden className="size-4" strokeWidth={1.5} />
                Começar a ler
              </Link>
            )}
            <Link
              href={`/books/${book.id}/original`}
              className={buttonClassName({ variant: chapterCount > 0 ? "secondary" : "primary" })}
            >
              <FileText aria-hidden className="size-4" strokeWidth={1.5} />
              Abrir PDF original
            </Link>
            <DeleteBookButton bookId={book.id} bookTitle={book.title} />
          </div>
        </div>
      </div>

      <TableOfContents chapters={content.chapters} />
    </article>
  );
}

function BookNotFound() {
  return (
    <section className="space-y-6">
      <BackToLibraryLink />
      <div className="max-w-xl space-y-2">
        <h1 className="font-serif text-headline-lg-mobile md:text-headline-lg">
          Livro não encontrado
        </h1>
        <p className="text-body-md text-on-surface-muted text-pretty">
          Ele pode ter sido excluído, ou foi importado em outro navegador. Os livros ficam guardados
          apenas no navegador onde foram importados.
        </p>
      </div>
    </section>
  );
}

function BackToLibraryLink() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-1.5 rounded-sm text-label-lg text-on-surface-muted transition-colors duration-150 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <ArrowLeft aria-hidden className="size-4" strokeWidth={1.5} />
      Biblioteca
    </Link>
  );
}
