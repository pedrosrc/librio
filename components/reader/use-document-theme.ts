"use client";

import { useLayoutEffect } from "react";
import type { ReadingTheme } from "@/lib/reading/reading-settings";

/**
 * Applies the reading theme to the whole document while the reader is shown, so the page
 * background, overscroll area and scrollbars follow it. `auto` leaves the app theme alone.
 * A layout effect avoids painting the default theme first.
 */
export function useDocumentTheme(theme: ReadingTheme) {
  useLayoutEffect(() => {
    if (theme === "auto") return;

    const root = document.documentElement;
    root.dataset.theme = theme;

    return () => {
      delete root.dataset.theme;
    };
  }, [theme]);
}
