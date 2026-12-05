import type { TextItem, TextMarkedContent } from "pdfjs-dist/types/src/display/api";
import type { TextFragment } from "@/lib/text-reflow/types";

export function toTextFragments(
  items: Array<TextItem | TextMarkedContent>,
): TextFragment[] {
  return items.filter(isTextItem).map((item) => {
    const [, , skewX, scaleY, x, y] = item.transform;

    return {
      text: item.str,
      x,
      y,
      width: item.width,
      fontSize: Math.hypot(skewX, scaleY),
    };
  });
}

function isTextItem(item: TextItem | TextMarkedContent): item is TextItem {
  return "str" in item;
}
