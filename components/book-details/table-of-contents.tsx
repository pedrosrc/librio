import Link from "next/link";
import type { Chapter } from "@/lib/text-reflow/types";

type TableOfContentsProps = {
  bookId: string;
  chapters: Chapter[];
};

export function TableOfContents({ bookId, chapters }: TableOfContentsProps) {
  return (
    <section aria-labelledby="table-of-contents-title" className="space-y-4">
      <h2
        id="table-of-contents-title"
        className="text-label-sm uppercase tracking-widest text-on-surface-muted"
      >
        Sumário
      </h2>
      {chapters.length > 0 ? (
        <ol className="divide-y divide-outline border-y border-outline">
          {chapters.map((chapter, chapterIndex) => (
            <li key={`${chapter.startPageNumber}-${chapterIndex}`}>
              <Link
                href={`/books/${bookId}/read?chapter=${chapterIndex + 1}`}
                className="group flex items-baseline justify-between gap-6 rounded-xs py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="font-serif text-title-md text-on-surface transition-colors duration-150 group-hover:text-primary">
                  {chapter.title}
                </span>
                <span className="shrink-0 font-mono text-mono-sm tabular-nums text-on-surface-muted">
                  p. {chapter.startPageNumber}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="max-w-xl border-y border-outline py-4 text-body-md text-on-surface-muted text-pretty">
          Este PDF não tem texto selecionável, então não há capítulos para a leitura refluída.
          As páginas originais continuam disponíveis.
        </p>
      )}
    </section>
  );
}
