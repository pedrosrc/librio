"use client";

import type { ImportItem } from "@/lib/import/import-state";
import { ImportDropZone } from "./import-drop-zone";
import { ImportListItem } from "./import-list-item";
import { usePdfImport } from "./pdf-import-provider";

export function PdfImporter() {
  const { items, persistenceStatus, addFiles, confirmOriginalOnlyImport, dismissItem } =
    usePdfImport();

  return (
    <div className="space-y-12">
      <div className="space-y-3">
        <ImportDropZone onFilesSelected={addFiles} />
        {persistenceStatus === "denied" && (
          <p className="text-body-sm text-on-surface-muted text-pretty">
            O navegador não garantiu armazenamento permanente. Se faltar espaço no
            dispositivo, ele pode apagar os livros guardados aqui. Adicionar o Librio aos
            favoritos costuma ajudar.
          </p>
        )}
      </div>

      <p role="status" className="sr-only">
        {describeImportStatus(items)}
      </p>

      {items.length > 0 && (
        <section aria-labelledby="import-list-title" className="space-y-4">
          <h2
            id="import-list-title"
            className="text-label-sm uppercase tracking-widest text-on-surface-muted"
          >
            Importações recentes
          </h2>
          <ul className="divide-y divide-outline border-y border-outline">
            {items.map((item) => (
              <ImportListItem
                key={item.id}
                item={item}
                onConfirmOriginalOnly={confirmOriginalOnlyImport}
                onDismiss={dismissItem}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** A summary that changes only when a volume finishes, so screen readers are not flooded with progress. */
function describeImportStatus(items: ImportItem[]) {
  const countByStatus = (status: ImportItem["status"]) =>
    items.filter((item) => item.status === status).length;
  const parts = [
    [countByStatus("imported"), "importado", "importados"],
    [countByStatus("awaiting-confirmation"), "aguardando confirmação", "aguardando confirmação"],
    [countByStatus("failed"), "com erro", "com erro"],
  ] as const;

  return parts
    .filter(([count]) => count > 0)
    .map(([count, singular, plural]) => `${count} ${count === 1 ? "volume" : "volumes"} ${count === 1 ? singular : plural}`)
    .join(", ");
}
