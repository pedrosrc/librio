"use client";

import { type KeyboardEvent, useRef } from "react";

export type TabItem<TabId extends string = string> = {
  id: TabId;
  label: string;
  count: number;
};

type TabListProps<TabId extends string> = {
  /** The id of the heading that names the tabs. */
  labelledBy: string;
  /** Keeps the ids of the tabs and their panel unique on the page. */
  idPrefix: string;
  tabs: TabItem<TabId>[];
  selectedTabId: TabId;
  onSelect: (tabId: TabId) => void;
};

/** The ids that tie a tab to the panel it shows. */
export function tabElementIds(idPrefix: string, tabId: string) {
  return { tab: `${idPrefix}-${tabId}-tab`, panel: `${idPrefix}-${tabId}-panel` };
}

/** Tabs with their counts; the arrow keys, Home and End move between them, as in any tab list. */
export function TabList<TabId extends string>({
  labelledBy,
  idPrefix,
  tabs,
  selectedTabId,
  onSelect,
}: TabListProps<TabId>) {
  const tabRefs = useRef(new Map<TabId, HTMLButtonElement>());

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const currentIndex = tabs.findIndex(({ id }) => id === selectedTabId);
    const nextIndexByKey: Record<string, number> = {
      ArrowRight: (currentIndex + 1) % tabs.length,
      ArrowLeft: (currentIndex - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const nextIndex = nextIndexByKey[event.key];
    if (nextIndex === undefined) return;

    event.preventDefault();
    const nextTabId = tabs[nextIndex].id;
    onSelect(nextTabId);
    tabRefs.current.get(nextTabId)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-labelledby={labelledBy}
      className="flex gap-8 overflow-x-auto overflow-y-hidden border-b border-outline [scrollbar-width:thin]"
    >
      {tabs.map(({ id, label, count }) => {
        const isSelected = id === selectedTabId;
        const ids = tabElementIds(idPrefix, id);

        return (
          <button
            key={id}
            ref={(tab) => {
              if (tab) tabRefs.current.set(id, tab);
              else tabRefs.current.delete(id);
            }}
            type="button"
            role="tab"
            id={ids.tab}
            aria-selected={isSelected}
            aria-controls={ids.panel}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onSelect(id)}
            onKeyDown={handleTabKeyDown}
            className={`-mb-px shrink-0 whitespace-nowrap rounded-xs border-b-2 pb-3 text-label-sm uppercase tracking-widest transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
              isSelected
                ? "border-primary text-on-surface"
                : "border-transparent text-on-surface-muted hover:text-on-surface"
            }`}
          >
            {label} <span className="font-mono tabular-nums">({count})</span>
          </button>
        );
      })}
    </div>
  );
}
