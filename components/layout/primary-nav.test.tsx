import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { PrimaryNavLinks } from "./primary-nav";

function getCurrentPageLinks() {
  return screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page")
    .map((link) => link.textContent);
}

describe("PrimaryNavLinks", () => {
  test("marks the library as current only on the root path", () => {
    render(<PrimaryNavLinks pathname="/" />);

    expect(getCurrentPageLinks()).toEqual(["Biblioteca"]);
  });

  test("marks search as current on nested search paths", () => {
    render(<PrimaryNavLinks pathname="/search/results" />);

    expect(getCurrentPageLinks()).toEqual(["Buscar"]);
  });

  test("marks no link as current on unrelated paths", () => {
    render(<PrimaryNavLinks pathname="/import" />);

    expect(getCurrentPageLinks()).toEqual([]);
  });

  test("marks no link as current while the pathname is unknown", () => {
    render(<PrimaryNavLinks pathname={null} />);

    expect(getCurrentPageLinks()).toEqual([]);
  });
});
