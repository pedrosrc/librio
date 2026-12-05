"use client";

import { FilePlus } from "lucide-react";
import Link from "next/link";
import { usePdfImport } from "@/components/import/pdf-import-provider";
import { buttonClassName } from "@/components/ui/button";
import { BookCard } from "./book-card";
import { useLibraryBooks } from "./use-library-books";

export function LibraryBooks() {
  const { items: importItems } = usePdfImport();
  const importedCount = importItems.filter((item) => item.status === "imported").length;
  const libraryBooks = useLibraryBooks(importedCount);

  if (libraryBooks.status === "loading") {
    return (
      <p role="status" className="text-body-md text-on-surface-muted">
        Abrindo a biblioteca…
      </p>
    );
  }

  if (libraryBooks.status === "failed") {
    return (
      <p role="alert" className="text-body-md text-error">
        Não foi possível abrir a biblioteca neste navegador. Recarregue a página para tentar de
        novo.
      </p>
    );
  }

  const { books } = libraryBooks;

  if (books.length === 0) {
    return (
      <section
        aria-labelledby="empty-library-title"
        className="flex flex-col items-start gap-4 border-y border-outline py-12"
      >
        <div className="max-w-md space-y-1">
          <h2 id="empty-library-title" className="font-serif text-headline-sm">
            Sua estante ainda está vazia
          </h2>
          <p className="text-body-md text-on-surface-muted text-pretty">
            Importe um livro em PDF para começar a ler numa coluna calma e refluível.
          </p>
        </div>
        <Link href="/import" className={buttonClassName({ variant: "primary" })}>
          <FilePlus aria-hidden className="size-4" strokeWidth={1.5} />
          Importar PDF
        </Link>
      </section>
    );
  }

  return (
    <section aria-labelledby="library-books-title" className="space-y-6">
      <div className="flex items-baseline justify-between border-b border-outline pb-2">
        <h2
          id="library-books-title"
          className="text-label-sm uppercase tracking-widest text-on-surface-muted"
        >
          Volumes
        </h2>
        <p className="font-mono text-mono-sm text-on-surface-muted">
          {books.length} {books.length === 1 ? "volume" : "volumes"}
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {books.map((book) => (
          <li key={book.id}>
            <BookCard book={book} />
          </li>
        ))}
      </ul>
    </section>
  );
}
