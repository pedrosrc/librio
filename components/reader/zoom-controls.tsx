import { ZoomIn, ZoomOut } from "lucide-react";

export const ZOOM_LEVELS = [0.75, 1, 1.25, 1.5, 2] as const;

type ZoomControlsProps = {
  zoom: number;
  onZoomChange: (zoom: number) => void;
};

const ZOOM_BUTTON_CLASS_NAME =
  "inline-flex size-8 items-center justify-center rounded-sm text-on-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40";

export function ZoomControls({ zoom, onZoomChange }: ZoomControlsProps) {
  const zoomIndex = ZOOM_LEVELS.findIndex((level) => level === zoom);

  return (
    <div className="flex items-center rounded-sm border border-outline">
      <button
        type="button"
        aria-label="Diminuir zoom"
        disabled={zoomIndex <= 0}
        onClick={() => onZoomChange(ZOOM_LEVELS[zoomIndex - 1])}
        className={ZOOM_BUTTON_CLASS_NAME}
      >
        <ZoomOut aria-hidden className="size-4" strokeWidth={1.5} />
      </button>
      <output
        aria-label="Zoom"
        className="hidden min-w-12 border-x border-outline px-1.5 text-center font-mono text-mono-sm tabular-nums text-on-surface sm:block"
      >
        {Math.round(zoom * 100)}%
      </output>
      <button
        type="button"
        aria-label="Aumentar zoom"
        disabled={zoomIndex >= ZOOM_LEVELS.length - 1}
        onClick={() => onZoomChange(ZOOM_LEVELS[zoomIndex + 1])}
        className={ZOOM_BUTTON_CLASS_NAME}
      >
        <ZoomIn aria-hidden className="size-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
