"use client";

import { ArrowLeft, BookOpen, FileText } from "lucide-react";
import Link from "next/link";
import { BookCover } from "@/components/library/book-cover";
import { buttonClassName } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { Book, BookContent } from "@/lib/books/types";
import { BookAnnotations } from "./book-annotations";
import { BookColophon } from "./book-colophon";
import { BookDetailsLoading } from "./book-details-loading";
import { DeleteBookButton } from "./delete-book-button";
import { TableOfContents } from "./table-of-contents";
import { useBook } from "@/components/books/use-book";
import { readingPercentage } from "@/lib/reading/reading-location";
import type { ReadingProgress } from "@/lib/reading/types";

export function BookDetails({ bookId }: { bookId: string }) {
  const bookState = useBook(bookId);

  switch (bookState.status) {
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
      return (
        <BookOverview
          book={bookState.book}
          content={bookState.content}
          progress={bookState.progress}
        />
      );
  }
}

type BookOverviewProps = {
  book: Book;
  content: BookContent;
  progress: ReadingProgress | undefined;
};

function BookOverview({ book, content, progress }: BookOverviewProps) {
  const chapterCount = content.chapters.length;
  const currentChapter = progress && content.chapters[progress.chapterIndex];
  const readHref = currentChapter
    ? `/books/${book.id}/read?chapter=${progress.chapterIndex + 1}`
    : `/books/${book.id}/read`;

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

          {progress && (
            <ReadingProgressSummary
              chapterTitle={currentChapter?.title}
              pageNumber={progress.pageNumber}
              pageCount={book.pageCount}
            />
          )}

          <div className="flex flex-wrap items-center gap-3">
            {chapterCount > 0 && (
              <Link
                href={readHref}
                className={buttonClassName({ variant: "primary" })}
              >
                <BookOpen aria-hidden className="size-4" strokeWidth={1.5} />
                {currentChapter ? "Continuar lendo" : "Começar a ler"}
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

      <TableOfContents bookId={book.id} chapters={content.chapters} />
      <BookAnnotations bookId={book.id} chapters={content.chapters} />
    </article>
  );
}

type ReadingProgressSummaryProps = {
  /** Missing for books read only in their original pages. */
  chapterTitle: string | undefined;
  pageNumber: number;
  pageCount: number;
};

function ReadingProgressSummary({ chapterTitle, pageNumber, pageCount }: ReadingProgressSummaryProps) {
  const percentage = readingPercentage(pageNumber, pageCount);

  return (
    <div className="space-y-2 rounded-sm border border-outline bg-surface p-4">
      <div className="flex items-baseline justify-between gap-4">
        <p className="min-w-0 truncate text-label-lg text-on-surface">
          {chapterTitle
            ? `Você parou em ${chapterTitle} · p. ${pageNumber}`
            : `Você parou na p. ${pageNumber}`}
        </p>
        <p className="font-mono text-mono-sm tabular-nums text-primary">{percentage}%</p>
      </div>
      <ProgressBar value={percentage} label="Progresso de leitura" />
    </div>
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
