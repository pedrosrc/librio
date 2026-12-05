import type { Metadata } from "next";
import { Suspense } from "react";
import { OriginalReader } from "@/components/reader/original-reader";
import { ReaderMessage } from "@/components/reader/reader-message";

export const metadata: Metadata = {
  title: "PDF original",
  robots: { index: false, follow: false },
};

export default function OriginalPdfPage({ params }: PageProps<"/books/[id]/original">) {
  return (
    <Suspense fallback={<ReaderMessage role="status">Abrindo o PDF…</ReaderMessage>}>
      {params.then(({ id }) => (
        <OriginalReader bookId={id} />
      ))}
    </Suspense>
  );
}
