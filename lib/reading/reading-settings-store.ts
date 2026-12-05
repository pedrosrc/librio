import { DEFAULT_READING_SETTINGS, parseReadingSettings, type ReadingSettings } from "./reading-settings";

const STORAGE_KEY = "librio:reading-settings";

type Listener = () => void;

const listeners = new Set<Listener>();
let currentSettings: ReadingSettings | null = null;

/**
 * Reading settings shaped for `useSyncExternalStore`. They live in memory and are
 * copied to localStorage: they are small, must be available synchronously to avoid a
 * flash of default styles, and reach other open tabs through the `storage` event.
 */
export function getReadingSettings(): ReadingSettings {
  currentSettings ??= loadStoredSettings();

  return currentSettings;
}

export function getDefaultReadingSettings(): ReadingSettings {
  return DEFAULT_READING_SETTINGS;
}

export function saveReadingSettings(settings: ReadingSettings) {
  currentSettings = settings;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable (private mode, full quota): the settings still apply in this tab.
  }

  notifyListeners();
}

export function subscribeToReadingSettings(listener: Listener) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", handleStorage);
  };
}

function handleStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;

  currentSettings = loadStoredSettings();
  notifyListeners();
}

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function loadStoredSettings(): ReadingSettings {
  try {
    const storedValue = localStorage.getItem(STORAGE_KEY);

    return storedValue === null
      ? DEFAULT_READING_SETTINGS
      : parseReadingSettings(JSON.parse(storedValue));
  } catch {
    return DEFAULT_READING_SETTINGS;
  }
}
