import type { Chapter } from "@/lib/text-reflow/types";

export function TableOfContents({ chapters }: { chapters: Chapter[] }) {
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
            <li
              key={`${chapter.startPageNumber}-${chapterIndex}`}
              className="flex items-baseline justify-between gap-6 py-3"
            >
              <span className="font-serif text-title-md text-on-surface">{chapter.title}</span>
              <span className="shrink-0 font-mono text-mono-sm tabular-nums text-on-surface-muted">
                p. {chapter.startPageNumber}
              </span>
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
