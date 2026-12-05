import { describe, expect, test } from "vitest";
import {
  changeFontSize,
  DEFAULT_READING_SETTINGS,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  parseReadingSettings,
} from "./reading-settings";

describe("parseReadingSettings", () => {
  test("keeps valid stored settings", () => {
    const settings = { theme: "sepia", fontSize: 22, lineHeight: 2, columnWidth: "narrow" };

    expect(parseReadingSettings(settings)).toEqual(settings);
  });

  test("replaces each invalid value with its default", () => {
    expect(
      parseReadingSettings({ theme: "neon", fontSize: "grande", lineHeight: 3, columnWidth: "wide" }),
    ).toEqual({ ...DEFAULT_READING_SETTINGS, columnWidth: "wide" });
  });

  test("keeps a stored font size within the allowed range", () => {
    expect(parseReadingSettings({ fontSize: 80 }).fontSize).toBe(MAX_FONT_SIZE);
    expect(parseReadingSettings({ fontSize: 4 }).fontSize).toBe(MIN_FONT_SIZE);
  });

  test.each([null, "texto", 42, undefined])("falls back to the defaults for %s", (storedSettings) => {
    expect(parseReadingSettings(storedSettings)).toEqual(DEFAULT_READING_SETTINGS);
  });
});

describe("changeFontSize", () => {
  test("steps the font size within the allowed range", () => {
    expect(changeFontSize(19, "larger")).toBe(20);
    expect(changeFontSize(19, "smaller")).toBe(18);
    expect(changeFontSize(MAX_FONT_SIZE, "larger")).toBe(MAX_FONT_SIZE);
    expect(changeFontSize(MIN_FONT_SIZE, "smaller")).toBe(MIN_FONT_SIZE);
  });
});
