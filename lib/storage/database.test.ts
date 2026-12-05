// @vitest-environment node
import "fake-indexeddb/auto";
import { forceCloseDatabase, IDBFactory } from "fake-indexeddb";
import { deleteDB, openDB, unwrap } from "idb";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

type DatabaseModule = typeof import("./database");

let databaseModule: DatabaseModule;

beforeEach(async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.resetModules();
  databaseModule = await import("./database");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getDatabase", () => {
  test("reuses the open connection", async () => {
    const firstConnection = await databaseModule.getDatabase();
    const secondConnection = await databaseModule.getDatabase();

    expect(secondConnection).toBe(firstConnection);
  });

  test("upgrades a version 1 database without losing books", async () => {
    const versionOneDatabase = await openDB("librio", 1, {
      upgrade(database) {
        database.createObjectStore("books", { keyPath: "id" }).createIndex("importedAt", "importedAt");
        database.createObjectStore("bookFiles", { keyPath: "bookId" });
      },
    });
    await versionOneDatabase.put("books", { id: "existing-book", importedAt: 1 });
    versionOneDatabase.close();

    const connection = await databaseModule.getDatabase();

    expect(connection.version).toBe(5);
    expect(connection.objectStoreNames.contains("bookContents")).toBe(true);
    expect(connection.objectStoreNames.contains("readingProgress")).toBe(true);
    expect(connection.objectStoreNames.contains("bookmarks")).toBe(true);
    expect(connection.objectStoreNames.contains("highlights")).toBe(true);
    await expect(connection.get("books", "existing-book")).resolves.toMatchObject({
      id: "existing-book",
    });
  });

  test("retries opening after a failed attempt", async () => {
    const newerDatabase = await openDB("librio", 6);
    newerDatabase.close();

    await expect(databaseModule.getDatabase()).rejects.toMatchObject({
      name: "VersionError",
    });

    await deleteDB("librio");
    const connection = await databaseModule.getDatabase();

    expect(connection.objectStoreNames.contains("books")).toBe(true);
  });

  test("reconnects after the browser terminates the connection", async () => {
    const terminatedConnection = await databaseModule.getDatabase();
    // fake-indexeddb types this parameter as the class instead of an instance; its README and runtime take the instance.
    forceCloseDatabase(
      unwrap(terminatedConnection) as unknown as Parameters<
        typeof forceCloseDatabase
      >[0],
    );

    const newConnection = await databaseModule.getDatabase();

    expect(newConnection).not.toBe(terminatedConnection);
    await expect(newConnection.count("books")).resolves.toBe(0);
  });

  test("releases the connection when another tab upgrades the schema", async () => {
    await databaseModule.getDatabase();

    const upgradedDatabase = await openDB("librio", 6);
    upgradedDatabase.close();

    await expect(databaseModule.getDatabase()).rejects.toMatchObject({
      name: "VersionError",
    });
  });
});
