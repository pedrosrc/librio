import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";

export const metadata: Metadata = {
  title: "Importar PDF · Librio",
};

export default function ImportPage() {
  return (
    <PageIntro
      title="Importar livros em PDF"
      description="O Librio extrai os capítulos e reorganiza o texto para uma leitura confortável."
    />
  );
}
