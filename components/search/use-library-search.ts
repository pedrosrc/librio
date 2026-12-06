"use client";

import { useEffect, useState } from "react";
import { type BookSearchResult, MINIMUM_QUERY_LENGTH, searchLibrary } from "@/lib/search/library-search";
import { foldQuery } from "@/lib/search/text-search";

export type LibrarySearchState = {
  /** `idle` while the query is too short to search. */
  status: "idle" | "searching" | "done" | "failed";
  /** The books where the query occurs, growing while the search goes on. */
  results: BookSearchResult[];
};

type SearchOutcome = LibrarySearchState & { foldedQuery: string };

/** Searches the library for a query, showing each book's results as soon as it is searched. */
export function useLibrarySearch(query: string): LibrarySearchState {
  const foldedQuery = foldQuery(query);
  const isSearchable = foldedQuery.length >= MINIMUM_QUERY_LENGTH;
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);

  useEffect(() => {
    if (!isSearchable) return;

    const searchController = new AbortController();
    const { signal } = searchController;

    async function search() {
      const results: BookSearchResult[] = [];

      for await (const result of searchLibrary(foldedQuery, signal)) {
        if (signal.aborted) return;

        results.push(result);
        setOutcome({ foldedQuery, status: "searching", results: [...results] });
      }

      if (!signal.aborted) setOutcome({ foldedQuery, status: "done", results });
    }

    search().catch(() => {
      if (!signal.aborted) setOutcome({ foldedQuery, status: "failed", results: NO_RESULTS });
    });

    // A search for an earlier query, or for a page no longer shown, stops reading books.
    return () => searchController.abort();
  }, [foldedQuery, isSearchable]);

  if (!isSearchable) return { status: "idle", results: NO_RESULTS };
  if (outcome?.foldedQuery !== foldedQuery) return { status: "searching", results: NO_RESULTS };

  return outcome;
}

/** Shared so that the empty list keeps its identity between renders. */
const NO_RESULTS: BookSearchResult[] = [];
