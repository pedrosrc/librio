import type { Book } from "@/lib/books/types";

const importDateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });
const fileSizeFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

type BookColophonProps = {
  book: Book;
  chapterCount: number;
};

export function BookColophon({ book, chapterCount }: BookColophonProps) {
  const entries = [
    ["Extensão", `${book.pageCount} ${book.pageCount === 1 ? "página" : "páginas"}`],
    ["Importado em", importDateFormat.format(book.importedAt)],
    ["Formato", chapterCount > 0 ? "PDF · Refluível" : "PDF original"],
    ["Arquivo", formatFileSize(book.fileSize)],
  ];

  return (
    <dl className="space-y-2 border-t border-outline pt-3">
      {entries.map(([term, description]) => (
        <div key={term} className="flex items-baseline justify-between gap-4">
          <dt className="text-body-sm text-on-surface-muted">{term}</dt>
          <dd className="text-right font-mono text-mono-sm tabular-nums text-on-surface">
            {description}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function formatFileSize(bytes: number) {
  const megabytes = bytes / (1024 * 1024);

  return megabytes >= 1
    ? `${fileSizeFormat.format(megabytes)} MB`
    : `${fileSizeFormat.format(Math.max(bytes / 1024, 0.1))} KB`;
}
