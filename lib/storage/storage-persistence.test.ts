import { afterEach, describe, expect, test, vi } from "vitest";
import { hasStorageRoomFor, requestPersistentStorage } from "./storage-persistence";

function stubStorage(storage: Partial<StorageManager> | undefined) {
  vi.stubGlobal("navigator", { ...navigator, storage });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requestPersistentStorage", () => {
  test("does not ask again when storage is already persistent", async () => {
    const persist = vi.fn();
    stubStorage({ persisted: async () => true, persist });

    await expect(requestPersistentStorage()).resolves.toBe("persisted");
    expect(persist).not.toHaveBeenCalled();
  });

  test.each([
    [true, "persisted"],
    [false, "denied"],
  ])("reports the browser answer (%s)", async (granted, expected) => {
    stubStorage({ persisted: async () => false, persist: async () => granted });

    await expect(requestPersistentStorage()).resolves.toBe(expected);
  });

  test("reports browsers without the Storage API as unsupported", async () => {
    stubStorage(undefined);

    await expect(requestPersistentStorage()).resolves.toBe("unsupported");
  });

  test("treats a failing request as unsupported", async () => {
    stubStorage({
      persisted: async () => false,
      persist: async () => {
        throw new Error("Not allowed");
      },
    });

    await expect(requestPersistentStorage()).resolves.toBe("unsupported");
  });
});

describe("hasStorageRoomFor", () => {
  const megabyte = 1024 * 1024;

  test("fits a file when the free quota covers it with overhead", async () => {
    stubStorage({ estimate: async () => ({ quota: 200 * megabyte, usage: 50 * megabyte }) });

    await expect(hasStorageRoomFor(100 * megabyte)).resolves.toBe(true);
  });

  test("rejects a file when the free quota is too small", async () => {
    stubStorage({ estimate: async () => ({ quota: 200 * megabyte, usage: 120 * megabyte }) });

    await expect(hasStorageRoomFor(100 * megabyte)).resolves.toBe(false);
  });

  test.each([
    ["no Storage API", undefined],
    ["an incomplete estimate", { estimate: async () => ({}) }],
    [
      "a failing estimate",
      {
        estimate: async () => {
          throw new Error("Unavailable");
        },
      },
    ],
  ])("assumes there is room with %s", async (_case, storage) => {
    stubStorage(storage);

    await expect(hasStorageRoomFor(100 * megabyte)).resolves.toBe(true);
  });
});
