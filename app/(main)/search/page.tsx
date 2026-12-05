import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";

export const metadata: Metadata = {
  title: "Buscar · Librio",
};

export default function SearchPage() {
  return (
    <PageIntro
      title="Buscar na biblioteca"
      description="Encontre palavras, expressões, títulos ou autores em todos os seus volumes."
    />
  );
}
