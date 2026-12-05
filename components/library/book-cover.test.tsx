import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { BookCover } from "./book-cover";

// jsdom does not implement object URLs.
beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:capa");
  URL.revokeObjectURL = vi.fn();
});

describe("BookCover", () => {
  test("shows the rendered cover and releases it when removed", () => {
    const coverImage = new Blob(["jpeg"], { type: "image/jpeg" });
    const { container, unmount } = render(
      <BookCover coverImage={coverImage} title="Cartas" author="Rilke" />,
    );

    expect(container.querySelector("img")?.getAttribute("src")).toBe("blob:capa");
    expect(URL.createObjectURL).toHaveBeenCalledWith(coverImage);

    unmount();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:capa");
  });

  test("composes a typographic cover when the book has no cover image", () => {
    const { container } = render(
      <BookCover coverImage={null} title="Manuscrito" author="Autor desconhecido" />,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("Manuscrito")).toBeDefined();
    expect(screen.getByText("Autor desconhecido")).toBeDefined();
  });
});
