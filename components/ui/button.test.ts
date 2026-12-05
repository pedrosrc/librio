import { describe, expect, test } from "vitest";
import { buttonClassName } from "./button";

function classList(className: string) {
  return className.split(/\s+/);
}

describe("buttonClassName", () => {
  test("uses only the small padding for the small size", () => {
    const classes = classList(buttonClassName({ size: "sm" }));

    expect(classes).toContain("px-3");
    expect(classes).toContain("py-1.5");
    expect(classes).not.toContain("px-4");
    expect(classes).not.toContain("py-2");
  });

  test("defaults to the primary variant with medium padding", () => {
    const classes = classList(buttonClassName());

    expect(classes).toContain("bg-primary");
    expect(classes).toContain("px-4");
    expect(classes).toContain("py-2");
  });
});
