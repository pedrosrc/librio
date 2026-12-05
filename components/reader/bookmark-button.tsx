import { Bookmark as BookmarkIcon } from "lucide-react";

type BookmarkButtonProps = {
  pageNumber: number;
  isBookmarked: boolean;
  onToggle: () => void;
};

/** Marks or unmarks the PDF page being read; in the reflowed text, the page of the current paragraph. */
export function BookmarkButton({ pageNumber, isBookmarked, onToggle }: BookmarkButtonProps) {
  return (
    <button
      type="button"
      aria-label="Marcar esta página"
      aria-pressed={isBookmarked}
      title={isBookmarked ? `Remover o marcador da p. ${pageNumber}` : `Marcar a p. ${pageNumber}`}
      onClick={onToggle}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-on-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:text-primary"
    >
      <BookmarkIcon
        aria-hidden
        className="size-4"
        strokeWidth={1.5}
        fill={isBookmarked ? "currentColor" : "none"}
      />
    </button>
  );
}
