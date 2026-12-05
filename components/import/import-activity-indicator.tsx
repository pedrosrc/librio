"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { usePdfImport } from "./pdf-import-provider";

/** Shows, from any page, that imports are still running or waiting for the reader. */
export function ImportActivityIndicator() {
  const { items } = usePdfImport();
  const activeCount = items.filter(
    (item) => item.status === "queued" || item.status === "processing" || item.status === "saving",
  ).length;
  const awaitingConfirmationCount = items.filter(
    (item) => item.status === "awaiting-confirmation",
  ).length;

  if (activeCount === 0 && awaitingConfirmationCount === 0) return null;

  const description =
    activeCount > 0
      ? `Importando ${activeCount} ${activeCount === 1 ? "volume" : "volumes"}`
      : `${awaitingConfirmationCount} ${awaitingConfirmationCount === 1 ? "volume aguarda" : "volumes aguardam"} confirmação`;

  return (
    <Link
      href="/import"
      className="flex items-center gap-2 rounded-sm text-label-lg text-on-surface-muted transition-colors duration-150 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {activeCount > 0 && (
        <LoaderCircle
          aria-hidden
          className="size-4 animate-spin text-primary motion-reduce:animate-none"
          strokeWidth={1.5}
        />
      )}
      <span className="sr-only md:not-sr-only">{description}</span>
      {activeCount === 0 && (
        <span aria-hidden className="size-2 rounded-full bg-primary md:hidden" />
      )}
    </Link>
  );
}
