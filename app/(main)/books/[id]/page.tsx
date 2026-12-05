import type { Metadata } from "next";
import { Suspense } from "react";
import { BookDetails } from "@/components/book-details/book-details";
import { BookDetailsLoading } from "@/components/book-details/book-details-loading";

export const metadata: Metadata = {
  title: "Livro",
  robots: { index: false, follow: false },
};

export default function BookPage({ params }: PageProps<"/books/[id]">) {
  return (
    <Suspense fallback={<BookDetailsLoading />}>
      {params.then(({ id }) => (
        <BookDetails bookId={id} />
      ))}
    </Suspense>
  );
}
