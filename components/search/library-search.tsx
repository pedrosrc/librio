"use client";

import { Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { MINIMUM_QUERY_LENGTH } from "@/lib/search/library-search";
import { SearchResults } from "./search-results";
import { type LibrarySearchState, useLibrarySearch } from "./use-library-search";

/** How long typing pauses before the query is searched. */
const TYPING_PAUSE_MS = 300;

/** Searches titles, authors and the text of every book; the query lives in the URL (`?q=`). */
export function LibrarySearch() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlQuery = searchParams.get("q") ?? "";
  const [typedQuery, setTypedQuery] = useState(urlQuery);
  // The query this page last put in the URL, to tell it apart from a navigation elsewhere.
  const [writtenQuery, setWrittenQuery] = useState(urlQuery);
  const [shownUrlQuery, setShownUrlQuery] = useState(urlQuery);
  const searchState = useLibrarySearch(urlQuery);
  const inputRef = useRef<HTMLInputElement>(null);

  if (urlQuery !== shownUrlQuery) {
    setShownUrlQuery(urlQuery);
    if (urlQuery !== writtenQuery) {
      setTypedQuery(urlQuery);
      setWrittenQuery(urlQuery);
    }
  }

  useEffect(() => {
    if (typedQuery === writtenQuery) return;

    const timeout = setTimeout(() => {
      setWrittenQuery(typedQuery);
      router.replace(searchPath(typedQuery), { scroll: false });
    }, TYPING_PAUSE_MS);
    return () => clearTimeout(timeout);
  }, [typedQuery, writtenQuery, router]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (typedQuery === writtenQuery) return;

    setWrittenQuery(typedQuery);
    router.replace(searchPath(typedQuery), { scroll: false });
  }

  function clearQuery() {
    setTypedQuery("");
    inputRef.current?.focus();
  }

  return (
    <div className="max-w-4xl space-y-10">
      <form role="search" onSubmit={handleSubmit} className="relative max-w-2xl">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-0 size-5 -translate-y-1/2 text-on-surface-muted"
          strokeWidth={1.5}
        />
        <input
          ref={inputRef}
          type="search"
          value={typedQuery}
          onChange={(event) => setTypedQuery(event.target.value)}
          aria-label="Buscar em títulos, autores e trechos"
          placeholder="Palavras, expressões, títulos ou autores…"
          autoComplete="off"
          enterKeyHint="search"
          className="w-full border-b border-outline-strong bg-transparent py-3 pr-11 pl-8 font-serif text-headline-sm text-on-surface placeholder:text-on-surface-muted/70 focus-visible:border-primary focus-visible:outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />
        {typedQuery && (
          <IconButton label="Limpar busca" onClick={clearQuery} className="absolute top-1/2 right-0 -translate-y-1/2">
            <X aria-hidden className="size-4" strokeWidth={1.5} />
          </IconButton>
        )}
      </form>

      <p aria-live="polite" className="text-body-sm text-on-surface-muted">
        {searchSummary(searchState, urlQuery)}
      </p>

      {searchState.status === "failed" ? (
        <p role="alert" className="text-body-md text-error">
          Não foi possível buscar na biblioteca deste navegador. Recarregue a página para tentar
          de novo.
        </p>
      ) : (
        <SearchResults key={urlQuery} results={searchState.results} />
      )}
    </div>
  );
}

function searchSummary({ status, results }: LibrarySearchState, query: string): string {
  if (status === "idle") {
    return query.trim() ? `Digite ao menos ${MINIMUM_QUERY_LENGTH} letras para buscar.` : "";
  }
  if (status === "failed") return "";
  if (status === "searching") return "Buscando…";

  const bookCount = results.length;
  if (bookCount === 0) return `Nada encontrado para “${query.trim()}”.`;

  const passageCount = results.reduce((count, result) => count + result.passageCount, 0);
  const books = `${bookCount} ${bookCount === 1 ? "livro" : "livros"}`;
  if (passageCount === 0) return books;

  return `${books} · ${passageCount} ${passageCount === 1 ? "trecho" : "trechos"}`;
}

function searchPath(query: string) {
  return query ? `/search?q=${encodeURIComponent(query)}` : "/search";
}
