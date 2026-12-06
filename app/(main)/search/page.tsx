import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/layout/page-intro";
import { LibrarySearch } from "@/components/search/library-search";

export const metadata: Metadata = {
  title: "Buscar",
  description:
    "Encontre palavras, expressões, títulos ou autores em todos os livros da sua biblioteca.",
  alternates: { canonical: "/search" },
};

export default function SearchPage() {
  return (
    <div className="space-y-10">
      <PageIntro
        title="Buscar na biblioteca"
        description="Encontre palavras, expressões, títulos ou autores em todos os seus volumes."
      />
      <Suspense>
        <LibrarySearch />
      </Suspense>
    </div>
  );
}
