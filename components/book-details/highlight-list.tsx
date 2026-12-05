import { X } from "lucide-react";
import Link from "next/link";
import { IconButton } from "@/components/ui/icon-button";
import type { Highlight } from "@/lib/reading/types";
import type { Chapter } from "@/lib/text-reflow/types";

type HighlightListProps = {
  bookId: string;
  chapters: Chapter[];
  highlights: Highlight[];
  onRemove: (highlightId: string) => void;
};

const highlightDateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });

/** The passages highlighted in the reflowed text, with their notes, in reading order; each opens its chapter of the text at its page. */
export function HighlightList({ bookId, chapters, highlights, onRemove }: HighlightListProps) {
  if (highlights.length === 0) {
    return (
      <p className="max-w-xl py-4 text-body-md text-on-surface-muted text-pretty">
        {chapters.length > 0
          ? "Nenhum trecho destacado ainda. Na leitura refluída, selecione um trecho e escolha “Destacar”."
          : "Sem texto selecionável, este PDF não tem trechos para destacar."}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-outline border-b border-outline">
      {highlights.map((highlight) => (
        <li key={highlight.id} className="grid grid-cols-1 items-baseline gap-4 py-8 md:grid-cols-12">
          <div className="space-y-1 md:col-span-3">
            <Link
              href={`/books/${bookId}/read?chapter=${highlight.chapterIndex + 1}&page=${highlight.pageNumber}`}
              className="rounded-xs font-mono text-mono-sm text-on-surface-muted transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {chapters[highlight.chapterIndex]?.title ?? "Trecho"} · p. {highlight.pageNumber}
            </Link>
            <p className="text-body-sm text-on-surface-muted">
              Destacado em {highlightDateFormat.format(highlight.createdAt)}
            </p>
          </div>
          <div className="flex items-start gap-4 md:col-span-9">
            <div className="min-w-0 flex-1 space-y-3">
              <blockquote className="whitespace-pre-line border-l-2 border-primary pl-4 font-serif text-title-md text-on-surface text-pretty">
                “{highlight.text}”
              </blockquote>
              {highlight.note && (
                <p className="whitespace-pre-line pl-4.5 text-body-md text-on-surface-muted text-pretty">
                  <span className="text-label-sm uppercase tracking-widest">Nota</span>{" "}
                  {highlight.note}
                </p>
              )}
            </div>
            <IconButton label="Remover destaque" onClick={() => onRemove(highlight.id)}>
              <X aria-hidden className="size-4" strokeWidth={1.5} />
            </IconButton>
          </div>
        </li>
      ))}
    </ul>
  );
}
