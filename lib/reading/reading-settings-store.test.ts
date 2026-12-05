import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MemoryStorage } from "@/lib/storage/test-memory-storage";
import { DEFAULT_READING_SETTINGS, type ReadingSettings } from "./reading-settings";

type ReadingSettingsStore = typeof import("./reading-settings-store");

const STORAGE_KEY = "librio:reading-settings";
const sepiaSettings: ReadingSettings = { theme: "sepia", fontSize: 22, lineHeight: 2, columnWidth: "wide" };

let store: ReadingSettingsStore;

beforeEach(async () => {
  vi.stubGlobal("localStorage", new MemoryStorage());
  vi.resetModules();
  store = await import("./reading-settings-store");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("reading settings store", () => {
  test("starts from the defaults", () => {
    expect(store.getReadingSettings()).toEqual(DEFAULT_READING_SETTINGS);
  });

  test("loads settings saved in an earlier visit", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sepiaSettings));
    vi.resetModules();
    store = await import("./reading-settings-store");

    expect(store.getReadingSettings()).toEqual(sepiaSettings);
  });

  test("ignores unreadable stored settings", async () => {
    localStorage.setItem(STORAGE_KEY, "{não é json");
    vi.resetModules();
    store = await import("./reading-settings-store");

    expect(store.getReadingSettings()).toEqual(DEFAULT_READING_SETTINGS);
  });

  test("saves settings, keeps the same snapshot until they change and notifies subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = store.subscribeToReadingSettings(listener);

    store.saveReadingSettings(sepiaSettings);

    expect(store.getReadingSettings()).toEqual(sepiaSettings);
    expect(store.getReadingSettings()).toBe(store.getReadingSettings());
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")).toEqual(sepiaSettings);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.saveReadingSettings(DEFAULT_READING_SETTINGS);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test("still applies settings in this tab when they cannot be stored", () => {
    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });

    store.saveReadingSettings(sepiaSettings);

    expect(store.getReadingSettings()).toEqual(sepiaSettings);
  });

  test("follows settings changed in another tab", () => {
    const listener = vi.fn();
    store.subscribeToReadingSettings(listener);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(sepiaSettings));
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getReadingSettings()).toEqual(sepiaSettings);
  });
});
