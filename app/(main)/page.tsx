import type { Metadata } from "next";
import { LibraryBooks } from "@/components/library/library-books";
import { PageIntro } from "@/components/layout/page-intro";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function LibraryPage() {
  return (
    <div className="space-y-12">
      <PageIntro
        title="Biblioteca"
        description="Processado localmente no seu navegador. Seus livros nunca saem do seu dispositivo."
      />
      <LibraryBooks />
    </div>
  );
}
