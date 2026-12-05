"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteBook } from "@/lib/books/book-repository";

type DeleteBookButtonProps = {
  bookId: string;
  bookTitle: string;
};

export function DeleteBookButton({ bookId, bookTitle }: DeleteBookButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [deletionStatus, setDeletionStatus] = useState<"idle" | "deleting" | "failed">("idle");

  function openDialog() {
    setDeletionStatus("idle");
    dialogRef.current?.showModal();
  }

  async function handleDeleteConfirm() {
    setDeletionStatus("deleting");

    try {
      await deleteBook(bookId);
      router.replace("/");
    } catch {
      setDeletionStatus("failed");
    }
  }

  return (
    <>
      <Button variant="tertiary" onClick={openDialog}>
        <Trash2 aria-hidden className="size-4" strokeWidth={1.5} />
        Excluir
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-book-title"
        aria-describedby="delete-book-description"
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-sm border border-outline bg-surface p-6 text-on-surface backdrop:bg-on-surface/30"
      >
        <div className="space-y-2">
          <h2 id="delete-book-title" className="font-serif text-headline-sm">
            Excluir este livro?
          </h2>
          <p id="delete-book-description" className="text-body-md text-on-surface-muted text-pretty">
            “{bookTitle}” e o PDF original serão apagados deste navegador. Essa ação não pode ser
            desfeita.
          </p>
          {deletionStatus === "failed" && (
            <p role="alert" className="text-body-sm text-error">
              Não foi possível excluir o livro. Tente de novo.
            </p>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="secondary"
            autoFocus
            disabled={deletionStatus === "deleting"}
            onClick={() => dialogRef.current?.close()}
          >
            Cancelar
          </Button>
          <Button
            variant="danger"
            disabled={deletionStatus === "deleting"}
            onClick={handleDeleteConfirm}
          >
            {deletionStatus === "deleting" ? "Excluindo…" : "Excluir livro"}
          </Button>
        </div>
      </dialog>
    </>
  );
}
