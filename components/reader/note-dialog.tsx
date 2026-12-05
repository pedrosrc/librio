"use client";

import { type FormEvent, type KeyboardEvent, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { Highlight } from "@/lib/reading/types";

type NoteDialogProps = {
  highlight: Highlight;
  onSave: (note: string) => void;
  /** Called once the dialog is closed, whether the note was saved or not. */
  onClose: () => void;
};

/** Writes or edits the note of a highlighted passage; a blank note removes it. */
export function NoteDialog({ highlight, onSave, onClose }: NoteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get("note");
    onSave(typeof note === "string" ? note : "");
    dialogRef.current?.close();
  }

  /** Ctrl or ⌘ with Enter saves, as Enter alone starts a new line. */
  function handleNoteKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="note-dialog-title"
      onClose={onClose}
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-sm border border-outline bg-surface p-6 text-on-surface backdrop:bg-on-surface/30"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <h2 id="note-dialog-title" className="font-serif text-headline-sm">
          {highlight.note ? "Editar nota" : "Nova nota"}
        </h2>
        <blockquote className="line-clamp-3 whitespace-pre-line border-l-2 border-primary pl-3 font-serif text-body-md text-on-surface-muted">
          “{highlight.text}”
        </blockquote>
        <div className="space-y-1.5">
          <label htmlFor="note-text" className="text-label-sm text-on-surface-muted">
            Sua nota
          </label>
          <textarea
            id="note-text"
            name="note"
            defaultValue={highlight.note ?? ""}
            rows={5}
            autoFocus
            onKeyDown={handleNoteKeyDown}
            aria-describedby={highlight.note ? "note-hint" : undefined}
            className="block w-full resize-y rounded-sm border border-outline bg-background px-3 py-2 text-body-md text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          {highlight.note && (
            <p id="note-hint" className="text-body-sm text-on-surface-muted">
              Deixe em branco para apagar a nota.
            </p>
          )}
        </div>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary">
            Salvar
          </Button>
        </div>
      </form>
    </dialog>
  );
}
