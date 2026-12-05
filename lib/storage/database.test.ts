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

  test("retries opening after a failed attempt", async () => {
    const newerDatabase = await openDB("librio", 2);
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

    const upgradedDatabase = await openDB("librio", 2);
    upgradedDatabase.close();

    await expect(databaseModule.getDatabase()).rejects.toMatchObject({
      name: "VersionError",
    });
  });
});
