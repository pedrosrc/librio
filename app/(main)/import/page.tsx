import type { Metadata } from "next";
import { PdfImporter } from "@/components/import/pdf-importer";
import { PageIntro } from "@/components/layout/page-intro";

export const metadata: Metadata = {
  title: "Importar PDF",
  description:
    "Importe livros em PDF e leia-os numa coluna refluível e confortável, processados localmente no seu navegador.",
  alternates: { canonical: "/import" },
};

export default function ImportPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-12">
      <PageIntro
        title="Importar livros em PDF"
        description="O Librio extrai a estrutura de capítulos e compõe o seu PDF numa coluna de leitura calma e refluível, mantendo as páginas originais intactas."
      />
      <PdfImporter />
    </div>
  );
}
