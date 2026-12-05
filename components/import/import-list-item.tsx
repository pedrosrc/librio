import { CircleAlert, CircleCheck, X } from "lucide-react";
import Link from "next/link";
import { IconButton } from "@/components/ui/icon-button";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { ImportFailure, ImportItem } from "@/lib/import/import-state";

type ImportListItemProps = {
  item: ImportItem;
  onConfirmOriginalOnly: (item: ImportItem) => void;
  onDismiss: (itemId: string) => void;
};

const failureMessages: Record<ImportFailure, string> = {
  "not-pdf": "Este arquivo não é um PDF.",
  "empty-file": "O arquivo está vazio.",
  "too-large": "O arquivo passa do limite de 250 MB.",
  "invalid-pdf": "Não foi possível ler este PDF. O arquivo pode estar corrompido.",
  "password-protected": "Este PDF é protegido por senha.",
  "storage-full": "Não há espaço suficiente no navegador para guardar este volume.",
  unknown: "Algo deu errado ao importar este volume.",
};

export function ImportListItem({ item, onConfirmOriginalOnly, onDismiss }: ImportListItemProps) {
  const fileName = <p className="text-title-md break-words">{item.file.name}</p>;

  switch (item.status) {
    case "queued":
    case "saving":
      return (
        <li className="py-4">
          {fileName}
          <p className="text-body-sm text-on-surface-muted">
            {item.status === "queued" ? "Na fila" : "Guardando na biblioteca…"}
          </p>
        </li>
      );

    case "processing": {
      const percentage = item.progress
        ? (item.progress.processedPages / item.progress.totalPages) * 100
        : 0;

      return (
        <li className="space-y-2.5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-0.5">
              {fileName}
              <p className="text-body-sm text-on-surface-muted">
                {item.progress
                  ? `Extraindo texto e detectando capítulos · Página ${item.progress.processedPages} de ${item.progress.totalPages}`
                  : "Abrindo o PDF…"}
              </p>
            </div>
            <span className="font-mono text-mono-sm tabular-nums text-primary">
              {Math.round(percentage)}%
            </span>
          </div>
          <ProgressBar value={percentage} label={`Importando ${item.file.name}`} />
        </li>
      );
    }

    case "imported":
      return (
        <li className="flex items-center justify-between gap-4 py-4">
          <div className="flex min-w-0 items-start gap-3">
            <CircleCheck aria-hidden className="mt-1 size-4 shrink-0 text-primary" strokeWidth={1.5} />
            <div className="min-w-0 space-y-0.5">
              {fileName}
              <p className="text-body-sm text-on-surface-muted">
                {describeImportedBook(item.summary.pageCount, item.summary.chapterCount)}
              </p>
            </div>
          </div>
          <Link
            href={`/books/${item.summary.bookId}`}
            className="shrink-0 rounded-sm text-label-lg text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Abrir livro →
          </Link>
        </li>
      );

    case "awaiting-confirmation":
      return (
        <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <CircleAlert aria-hidden className="mt-1 size-4 shrink-0 text-error" strokeWidth={1.5} />
            <div className="min-w-0 space-y-0.5">
              {fileName}
              <p className="text-body-sm text-error">
                Nenhum texto selecionável encontrado. Importar apenas como PDF original?
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2 pl-7 sm:pl-0">
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              className="rounded-sm px-3 py-1 text-label-lg text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Descartar
            </button>
            <button
              type="button"
              onClick={() => onConfirmOriginalOnly(item)}
              className="rounded-sm border border-outline-strong px-3 py-1 text-label-lg hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Importar PDF original
            </button>
          </div>
        </li>
      );

    case "failed":
      return (
        <li className="flex items-start justify-between gap-4 py-4">
          <div className="flex min-w-0 items-start gap-3">
            <CircleAlert aria-hidden className="mt-1 size-4 shrink-0 text-error" strokeWidth={1.5} />
            <div className="min-w-0 space-y-0.5">
              {fileName}
              <p className="text-body-sm text-error">{failureMessages[item.failure]}</p>
            </div>
          </div>
          <IconButton label={`Remover ${item.file.name} da lista`} onClick={() => onDismiss(item.id)}>
            <X aria-hidden className="size-4" strokeWidth={1.5} />
          </IconButton>
        </li>
      );
  }
}

function describeImportedBook(pageCount: number, chapterCount: number) {
  const pages = `${pageCount} ${pageCount === 1 ? "página" : "páginas"}`;
  const structure =
    chapterCount === 0
      ? "apenas PDF original"
      : `${chapterCount} ${chapterCount === 1 ? "capítulo" : "capítulos"}`;

  return `Pronto · ${pages} · ${structure}`;
}
