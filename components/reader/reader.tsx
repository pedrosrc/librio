"use client";

import Link from "next/link";
import { useBook } from "@/components/books/use-book";
import { buttonClassName } from "@/components/ui/button";
import { ReaderMessage } from "./reader-message";
import { ReflowedReader } from "./reflowed-reader";

export function Reader({ bookId }: { bookId: string }) {
  const bookState = useBook(bookId);

  switch (bookState.status) {
    case "loading":
      return <ReaderMessage role="status">Abrindo o livro…</ReaderMessage>;
    case "failed":
      return (
        <ReaderMessage role="alert">
          Não foi possível abrir este livro neste navegador. Recarregue a página para tentar de novo.
        </ReaderMessage>
      );
    case "not-found":
      return (
        <ReaderMessage action={<BackLink href="/">Ir para a biblioteca</BackLink>}>
          Este livro não está neste navegador. Ele pode ter sido excluído, ou foi importado em outro
          navegador.
        </ReaderMessage>
      );
    case "ready":
      if (bookState.content.chapters.length === 0) {
        return (
          <ReaderMessage
            action={<BackLink href={`/books/${bookId}/original`}>Abrir PDF original</BackLink>}
          >
            Este PDF não tem texto selecionável, então só pode ser lido nas páginas originais.
          </ReaderMessage>
        );
      }

      return (
        <ReflowedReader
          book={bookState.book}
          chapters={bookState.content.chapters}
          initialProgress={bookState.progress}
        />
      );
  }
}

function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={buttonClassName({ variant: "secondary" })}>
      {children}
    </Link>
  );
}
