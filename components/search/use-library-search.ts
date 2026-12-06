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

    let isCurrent = true;

    async function search() {
      const results: BookSearchResult[] = [];

      for await (const result of searchLibrary(foldedQuery)) {
        if (!isCurrent) return;

        results.push(result);
        setOutcome({ foldedQuery, status: "searching", results: [...results] });
      }

      if (isCurrent) setOutcome({ foldedQuery, status: "done", results });
    }

    search().catch(() => {
      if (isCurrent) setOutcome({ foldedQuery, status: "failed", results: NO_RESULTS });
    });

    return () => {
      isCurrent = false;
    };
  }, [foldedQuery, isSearchable]);

  if (!isSearchable) return { status: "idle", results: NO_RESULTS };
  if (outcome?.foldedQuery !== foldedQuery) return { status: "searching", results: NO_RESULTS };

  return outcome;
}

/** Shared so that the empty list keeps its identity between renders. */
const NO_RESULTS: BookSearchResult[] = [];
