import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";

export const metadata: Metadata = {
  title: "Buscar",
  description:
    "Encontre palavras, expressões, títulos ou autores em todos os livros da sua biblioteca.",
  alternates: { canonical: "/search" },
};

export default function SearchPage() {
  return (
    <PageIntro
      title="Buscar na biblioteca"
      description="Encontre palavras, expressões, títulos ou autores em todos os seus volumes."
    />
  );
}
