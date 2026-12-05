export const READING_THEMES = ["auto", "light", "sepia", "dark"] as const;
export const LINE_HEIGHTS = [1.4, 1.7, 2] as const;
export const COLUMN_WIDTHS = ["narrow", "medium", "wide"] as const;

export const MIN_FONT_SIZE = 15;
export const MAX_FONT_SIZE = 27;
const FONT_SIZE_STEP = 1;

export type ReadingTheme = (typeof READING_THEMES)[number];
export type LineHeight = (typeof LINE_HEIGHTS)[number];
export type ColumnWidth = (typeof COLUMN_WIDTHS)[number];

export type ReadingSettings = {
  /** `auto` follows the rest of the app, which follows the system color scheme. */
  theme: ReadingTheme;
  fontSize: number;
  lineHeight: LineHeight;
  columnWidth: ColumnWidth;
};

export const DEFAULT_READING_SETTINGS: ReadingSettings = {
  theme: "auto",
  fontSize: 19,
  lineHeight: 1.7,
  columnWidth: "medium",
};

/** Reads stored settings defensively: anything missing or invalid falls back to the default. */
export function parseReadingSettings(storedSettings: unknown): ReadingSettings {
  if (typeof storedSettings !== "object" || storedSettings === null) {
    return DEFAULT_READING_SETTINGS;
  }

  const { theme, fontSize, lineHeight, columnWidth } = storedSettings as Record<string, unknown>;

  return {
    theme: includes(READING_THEMES, theme) ? theme : DEFAULT_READING_SETTINGS.theme,
    fontSize:
      typeof fontSize === "number" && Number.isFinite(fontSize)
        ? clampFontSize(fontSize)
        : DEFAULT_READING_SETTINGS.fontSize,
    lineHeight: includes(LINE_HEIGHTS, lineHeight) ? lineHeight : DEFAULT_READING_SETTINGS.lineHeight,
    columnWidth: includes(COLUMN_WIDTHS, columnWidth)
      ? columnWidth
      : DEFAULT_READING_SETTINGS.columnWidth,
  };
}

export function changeFontSize(fontSize: number, direction: "smaller" | "larger") {
  return clampFontSize(fontSize + (direction === "larger" ? FONT_SIZE_STEP : -FONT_SIZE_STEP));
}

function clampFontSize(fontSize: number) {
  return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(fontSize)));
}

function includes<Option>(options: readonly Option[], candidate: unknown): candidate is Option {
  return options.includes(candidate as Option);
}
