// @vitest-environment node
import { describe, expect, test } from "vitest";
import { PdfProcessingError } from "./pdf-processing-error";
import { processPdf } from "./process-pdf";

describe("processPdf", () => {
  test("reports a file that cannot be read as a processing error", async () => {
    const readFailure = new DOMException("The file could not be read.", "NotReadableError");
    const unreadableFile = {
      name: "livro.pdf",
      size: 10,
      arrayBuffer: () => Promise.reject(readFailure),
    } as unknown as File;

    const processing = processPdf(unreadableFile);

    await expect(processing).rejects.toBeInstanceOf(PdfProcessingError);
    await expect(processing).rejects.toMatchObject({ failure: "unknown", cause: readFailure });
  });
});
