"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { ReadingSettings } from "@/lib/reading/reading-settings";
import {
  getDefaultReadingSettings,
  getReadingSettings,
  saveReadingSettings,
  subscribeToReadingSettings,
} from "@/lib/reading/reading-settings-store";

export function useReadingSettings() {
  const settings = useSyncExternalStore(
    subscribeToReadingSettings,
    getReadingSettings,
    getDefaultReadingSettings,
  );

  const updateSettings = useCallback((changes: Partial<ReadingSettings>) => {
    saveReadingSettings({ ...getReadingSettings(), ...changes });
  }, []);

  return { settings, updateSettings };
}
