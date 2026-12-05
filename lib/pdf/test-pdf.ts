import { createRequire } from "node:module";
import { dirname } from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PDFDocumentProxy } from "pdfjs-dist";

// Test-only helpers: build small PDFs in memory and open them with PDF.js in Node.

const standardFontDataUrl = `${dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"))}/standard_fonts/`;

export async function openTestPdf(
  data: Uint8Array,
): Promise<{ pdfDocument: PDFDocumentProxy; close: () => Promise<void> }> {
  const loadingTask = getDocument({ data, standardFontDataUrl });
  const pdfDocument = await loadingTask.promise;

  return { pdfDocument, close: () => loadingTask.destroy() };
}

type TestPdfLine = {
  text: string;
  x?: number;
  y: number;
  fontSize?: number;
};

type TestPdfOutlineEntry = {
  title: string;
  pageNumber: number;
  children?: TestPdfOutlineEntry[];
};

type TestPdfOptions = {
  title?: string;
  author?: string;
  pages: TestPdfLine[][];
  outline?: TestPdfOutlineEntry[];
};

/** Builds a minimal, valid PDF (Helvetica, WinAnsi) with optional metadata and outline. */
export function createTestPdf({ title, author, pages, outline = [] }: TestPdfOptions): Uint8Array {
  const objects: string[] = [];
  const addObject = (body: string) => {
    objects.push(body);
    return objects.length;
  };
  const reserveObject = () => addObject("");

  const catalogId = reserveObject();
  const pagesId = reserveObject();
  const fontId = addObject(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  );

  const pageIds = pages.map((lines) => {
    const content = lines
      .map(
        (line) =>
          `BT /F1 ${line.fontSize ?? 12} Tf ${line.x ?? 72} ${line.y} Td (${escapePdfString(line.text)}) Tj ET`,
      )
      .join("\n");
    const contentId = addObject(`<< /Length ${latin1Length(content)} >>\nstream\n${content}\nendstream`);

    return addObject(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`,
    );
  });

  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  /** Writes sibling outline entries under a parent and returns the First/Last/Count keys. */
  const addOutlineLevel = (entries: TestPdfOutlineEntry[], parentId: number): string => {
    const entryIds = entries.map(() => reserveObject());
    entries.forEach((entry, index) => {
      const siblings = [
        index > 0 ? `/Prev ${entryIds[index - 1]} 0 R` : "",
        index < entryIds.length - 1 ? `/Next ${entryIds[index + 1]} 0 R` : "",
      ].join(" ");
      const children = entry.children?.length
        ? addOutlineLevel(entry.children, entryIds[index])
        : "";
      objects[entryIds[index] - 1] =
        `<< /Title (${escapePdfString(entry.title)}) /Parent ${parentId} 0 R ${siblings} ${children} /Dest [${pageIds[entry.pageNumber - 1]} 0 R /XYZ 0 792 0] >>`;
    });

    return `/First ${entryIds[0]} 0 R /Last ${entryIds[entryIds.length - 1]} 0 R /Count ${entryIds.length}`;
  };

  let outlineReference = "";
  if (outline.length > 0) {
    const outlinesId = reserveObject();
    objects[outlinesId - 1] = `<< /Type /Outlines ${addOutlineLevel(outline, outlinesId)} >>`;
    outlineReference = ` /Outlines ${outlinesId} 0 R`;
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R${outlineReference} >>`;

  const infoEntries = [
    title ? `/Title (${escapePdfString(title)})` : "",
    author ? `/Author (${escapePdfString(author)})` : "",
  ].join(" ");
  const infoId = addObject(`<< ${infoEntries} >>`);

  let pdf = "%PDF-1.7\n";
  const offsets = objects.map((body, index) => {
    const offset = latin1Length(pdf);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xrefOffset = latin1Length(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Uint8Array.from(pdf, (character) => character.charCodeAt(0));
}

function escapePdfString(text: string) {
  return text.replace(/[\\()]/g, (character) => `\\${character}`);
}

function latin1Length(text: string) {
  return text.length;
}
