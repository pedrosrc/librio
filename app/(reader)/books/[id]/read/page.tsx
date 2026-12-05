import type { Metadata } from "next";
import { Suspense } from "react";
import { Reader } from "@/components/reader/reader";
import { ReaderMessage } from "@/components/reader/reader-message";

export const metadata: Metadata = {
  title: "Leitura · Librio",
};

export default function ReadPage({ params }: PageProps<"/books/[id]/read">) {
  return (
    <Suspense fallback={<ReaderMessage role="status">Abrindo o livro…</ReaderMessage>}>
      {params.then(({ id }) => (
        <Reader bookId={id} />
      ))}
    </Suspense>
  );
}
