"use client";

import { BookPlus, FolderOpen, ShieldCheck } from "lucide-react";
import { type DragEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type ImportDropZoneProps = {
  onFilesSelected: (files: File[]) => void;
};

export function ImportDropZone({ onFilesSelected }: ImportDropZoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  function handleDragOver(event: DragEvent<HTMLElement>) {
    if (!event.dataTransfer.types.includes("Files")) return;

    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setIsDraggingOver(true);
  }

  function handleDragLeave(event: DragEvent<HTMLElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;

    setIsDraggingOver(false);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setIsDraggingOver(false);
    onFilesSelected(Array.from(event.dataTransfer.files));
  }

  return (
    <section
      aria-labelledby="import-drop-zone-title"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`space-y-4 rounded-md border border-dashed p-8 text-center transition-colors duration-150 ease-state-change sm:p-12 ${
        isDraggingOver
          ? "border-primary bg-surface-subtle"
          : "border-outline-strong bg-surface"
      }`}
    >
      <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-outline bg-surface-subtle text-primary">
        <BookPlus aria-hidden className="size-5" strokeWidth={1.5} />
      </div>

      <div className="space-y-1">
        <h2 id="import-drop-zone-title" className="font-serif text-headline-sm">
          Solte um volume em PDF aqui
        </h2>
        <p className="text-body-sm text-on-surface-muted">
          Um ou vários arquivos PDF de até 250 MB
        </p>
      </div>

      <div className="pt-2">
        <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
          <FolderOpen aria-hidden className="size-4 text-on-surface-muted" strokeWidth={1.5} />
          Escolher arquivos
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          aria-label="Escolher arquivos PDF"
          onChange={(event) => {
            onFilesSelected(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </div>

      <p className="flex items-center justify-center gap-2 pt-4 text-body-sm text-on-surface-muted">
        <ShieldCheck aria-hidden className="size-4 shrink-0 text-primary" strokeWidth={1.5} />
        Processado localmente no seu navegador. Seus livros nunca saem do seu dispositivo.
      </p>
    </section>
  );
}
