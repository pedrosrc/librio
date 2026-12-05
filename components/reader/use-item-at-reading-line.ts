"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { findItemAtThreshold } from "@/lib/reading/reading-location";

/** Distance from the top of the viewport, below the sticky top bar, where the reader is considered to be. */
const READING_LINE_OFFSET = 96;
/** Items scrolled to the reading line can land a fraction of a pixel below it. */
const SUBPIXEL_TOLERANCE = 1;
const BOTTOM_TOLERANCE = 2;

type UseItemAtReadingLineOptions = {
  containerRef: RefObject<HTMLElement | null>;
  /** Selects the items in reading order inside the container, e.g. paragraphs or pages. */
  itemSelector: string;
  itemCount: number;
  /** Item scrolled to when the view opens; 0 opens it at the top. */
  initialItemIndex: number;
};

/**
 * Follows which item of a long reading view is at the reading line while scrolling,
 * and scrolls back to the initial item when the view opens.
 */
export function useItemAtReadingLine({
  containerRef,
  itemSelector,
  itemCount,
  initialItemIndex,
}: UseItemAtReadingLineOptions) {
  const [itemIndex, setItemIndex] = useState(initialItemIndex);
  const openingItemIndex = useRef(initialItemIndex);

  const findItemElements = useCallback(
    () => [...(containerRef.current?.querySelectorAll<HTMLElement>(itemSelector) ?? [])],
    [containerRef, itemSelector],
  );

  const scrollToItem = useCallback(
    (targetIndex: number) => findItemElements()[targetIndex]?.scrollIntoView({ block: "start" }),
    [findItemElements],
  );

  useEffect(() => {
    if (openingItemIndex.current > 0) {
      scrollToItem(openingItemIndex.current);
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [scrollToItem]);

  useEffect(() => {
    const container = containerRef.current;
    const itemElements = findItemElements();
    let animationFrame = 0;

    const updateItemIndex = () => {
      animationFrame = 0;
      // Scrolling can still reach this view right after Next.js hides it to show another
      // route; hidden items all measure 0, which would look like the end of the view.
      if (!container || container.getClientRects().length === 0 || itemElements.length === 0) {
        return;
      }

      const isAtBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - BOTTOM_TOLERANCE;

      setItemIndex(
        isAtBottom
          ? itemElements.length - 1
          : findItemAtThreshold(
              itemElements.length,
              (elementIndex) => itemElements[elementIndex].getBoundingClientRect().top,
              READING_LINE_OFFSET + SUBPIXEL_TOLERANCE,
            ),
      );
    };
    const handleScroll = () => {
      animationFrame ||= requestAnimationFrame(updateItemIndex);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(animationFrame);
    };
  }, [containerRef, findItemElements, itemCount]);

  return { itemIndex, scrollToItem };
}
