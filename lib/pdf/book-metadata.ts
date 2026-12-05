type BookMetadata = {
  title: string;
  author: string | null;
};

const PLACEHOLDER_TITLE_PATTERN = /^(untitled|sem t[ií]tulo|document\d*)$/i;
const FILE_NAME_TITLE_PATTERN = /\.(pdf|docx?|odt|rtf|indd|tex)$/i;

/** Reads title and author from the PDF info dictionary, falling back to the file name. */
export function resolveBookMetadata(info: unknown, fileName: string): BookMetadata {
  const title = readInfoText(info, "Title");
  const author = readInfoText(info, "Author");

  return {
    title: title && isMeaningfulTitle(title) ? title : titleFromFileName(fileName),
    author,
  };
}

export function titleFromFileName(fileName: string) {
  const title = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_\-.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return title ? title.charAt(0).toUpperCase() + title.slice(1) : "Volume sem título";
}

function readInfoText(info: unknown, key: "Title" | "Author") {
  if (typeof info !== "object" || info === null || !(key in info)) return null;

  const value = (info as Record<string, unknown>)[key];
  if (typeof value !== "string") return null;

  const text = value.replace(/\s+/g, " ").trim();
  return text.length > 0 ? text : null;
}

function isMeaningfulTitle(title: string) {
  return !PLACEHOLDER_TITLE_PATTERN.test(title) && !FILE_NAME_TITLE_PATTERN.test(title);
}
