"use client";

import { useBook } from "@/components/books/use-book";
import { OriginalPdfReader } from "./original-pdf-reader";
import { ReaderMessage } from "./reader-message";

export function OriginalReader({ bookId }: { bookId: string }) {
  const bookState = useBook(bookId);

  switch (bookState.status) {
    case "loading":
      return <ReaderMessage role="status">Abrindo o PDF…</ReaderMessage>;
    case "failed":
      return (
        <ReaderMessage role="alert">
          Não foi possível abrir este livro neste navegador. Recarregue a página para tentar de novo.
        </ReaderMessage>
      );
    case "not-found":
      return (
        <ReaderMessage>
          Este livro não está neste navegador. Ele pode ter sido excluído, ou foi importado em outro
          navegador.
        </ReaderMessage>
      );
    case "ready":
      return (
        <OriginalPdfReader
          book={bookState.book}
          chapters={bookState.content.chapters}
          initialProgress={bookState.progress}
        />
      );
  }
}
