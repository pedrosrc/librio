"use client";

import { Minus, Plus, X } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import {
  changeFontSize,
  type ColumnWidth,
  DEFAULT_READING_SETTINGS,
  type LineHeight,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  type ReadingTheme,
} from "@/lib/reading/reading-settings";
import { SegmentedControl } from "./segmented-control";
import { useReadingSettings } from "./use-reading-settings";

const THEME_OPTIONS: { value: ReadingTheme; label: string; previewTheme?: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "light", label: "Claro", previewTheme: "light" },
  { value: "sepia", label: "Sépia", previewTheme: "sepia" },
  { value: "dark", label: "Escuro", previewTheme: "dark" },
];

const LINE_HEIGHT_OPTIONS: { value: LineHeight; label: string }[] = [
  { value: 1.4, label: "1,4" },
  { value: 1.7, label: "1,7" },
  { value: 2, label: "2,0" },
];

const COLUMN_WIDTH_OPTIONS: { value: ColumnWidth; label: string }[] = [
  { value: "narrow", label: "Estreita" },
  { value: "medium", label: "Média" },
  { value: "wide", label: "Larga" },
];

const SMALL_ICON_BUTTON_CLASS_NAME =
  "inline-flex items-center justify-center rounded-sm text-on-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40";

/** The "Aa" button of the reader and the panel with the reading preferences. */
export function ReadingSettingsMenu() {
  const { settings, updateSettings } = useReadingSettings();
  const panelId = useId();
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        aria-label="Configurações de leitura"
        title="Configurações de leitura"
        className="inline-flex h-9 items-center justify-center rounded-sm border border-outline bg-surface-subtle px-2.5 font-serif text-title-md text-on-surface transition-colors duration-150 hover:border-outline-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        Aa
      </button>

      <div
        id={panelId}
        popover="auto"
        role="dialog"
        aria-labelledby={titleId}
        className="fixed inset-auto top-16 right-4 m-0 w-[min(20rem,calc(100vw-2rem))] space-y-5 rounded-md border border-outline bg-surface p-4 text-on-surface shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-outline pb-2">
          <h2 id={titleId} className="text-label-lg">
            Preferências de leitura
          </h2>
          <button
            type="button"
            aria-label="Fechar preferências"
            popoverTarget={panelId}
            popoverTargetAction="hide"
            className={`size-7 ${SMALL_ICON_BUTTON_CLASS_NAME}`}
          >
            <X aria-hidden className="size-3.5" strokeWidth={1.5} />
          </button>
        </div>

        <SegmentedControl
          legend="Tema"
          options={THEME_OPTIONS}
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme })}
        />

        <div className="flex items-center justify-between gap-4">
          <span className="text-body-sm">Tamanho da fonte</span>
          <div className="flex items-center rounded-sm border border-outline">
            <button
              type="button"
              aria-label="Diminuir fonte"
              disabled={settings.fontSize <= MIN_FONT_SIZE}
              onClick={() => updateSettings({ fontSize: changeFontSize(settings.fontSize, "smaller") })}
              className={`size-8 ${SMALL_ICON_BUTTON_CLASS_NAME}`}
            >
              <Minus aria-hidden className="size-3.5" strokeWidth={1.5} />
            </button>
            <output
              aria-label="Tamanho da fonte"
              className="min-w-14 border-x border-outline px-2 text-center font-mono text-mono-sm tabular-nums"
            >
              {settings.fontSize} px
            </output>
            <button
              type="button"
              aria-label="Aumentar fonte"
              disabled={settings.fontSize >= MAX_FONT_SIZE}
              onClick={() => updateSettings({ fontSize: changeFontSize(settings.fontSize, "larger") })}
              className={`size-8 ${SMALL_ICON_BUTTON_CLASS_NAME}`}
            >
              <Plus aria-hidden className="size-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <SegmentedControl
          legend="Entrelinha"
          options={LINE_HEIGHT_OPTIONS}
          value={settings.lineHeight}
          onChange={(lineHeight) => updateSettings({ lineHeight })}
        />

        <SegmentedControl
          legend="Largura da coluna"
          options={COLUMN_WIDTH_OPTIONS}
          value={settings.columnWidth}
          onChange={(columnWidth) => updateSettings({ columnWidth })}
        />

        <Button
          variant="tertiary"
          size="sm"
          className="w-full"
          onClick={() => updateSettings(DEFAULT_READING_SETTINGS)}
        >
          Restaurar padrão
        </Button>
      </div>
    </>
  );
}
