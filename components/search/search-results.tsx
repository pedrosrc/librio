"use client";

import Link from "next/link";
import { useState } from "react";
import { BookCover } from "@/components/library/book-cover";
import { type TabItem, TabList, tabElementIds } from "@/components/ui/tab-list";
import type { BookSearchResult, PassageMatch } from "@/lib/search/library-search";
import type { Excerpt } from "@/lib/search/text-search";

const ALL_BOOKS_TAB = "all";
const PASSAGES_ID_PREFIX = "search";

/** The books whose title or author has the query, then the passages that have it, grouped by book. */
export function SearchResults({ results }: { results: BookSearchResult[] }) {
  const matchingBooks = results.filter((result) => result.matchesBook);
  const booksWithPassages = results.filter((result) => result.passageCount > 0);

  return (
    <div className="space-y-16">
      {matchingBooks.length > 0 && <MatchingBooks results={matchingBooks} />}
      {booksWithPassages.length > 0 && <MatchingPassages results={booksWithPassages} />}
    </div>
  );
}

function MatchingBooks({ results }: { results: BookSearchResult[] }) {
  return (
    <section aria-labelledby="matching-books-title" className="space-y-4">
      <h2 id="matching-books-title" className="text-label-sm uppercase tracking-widest text-on-surface-muted">
        Livros
      </h2>
      <ul className="divide-y divide-outline border-y border-outline">
        {results.map(({ book }) => (
          <li key={book.id}>
            <BookHeading book={book} detail={book.author} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function MatchingPassages({ results }: { results: BookSearchResult[] }) {
  const [selectedTab, setSelectedTab] = useState(ALL_BOOKS_TAB);
  const totalPassageCount = results.reduce((count, result) => count + result.passageCount, 0);
  const tabs: TabItem[] = [
    { id: ALL_BOOKS_TAB, label: "Todos", count: totalPassageCount },
    ...results.map(({ book, passageCount }) => ({ id: book.id, label: book.title, count: passageCount })),
  ];
  const shownResults =
    selectedTab === ALL_BOOKS_TAB ? results : results.filter(({ book }) => book.id === selectedTab);
  const panelIds = tabElementIds(PASSAGES_ID_PREFIX, selectedTab);

  return (
    <section aria-labelledby="matching-passages-title" className="space-y-4">
      <h2 id="matching-passages-title" className="text-label-sm uppercase tracking-widest text-on-surface-muted">
        Trechos
      </h2>
      <TabList
        labelledBy="matching-passages-title"
        idPrefix={PASSAGES_ID_PREFIX}
        tabs={tabs}
        selectedTabId={selectedTab}
        onSelect={setSelectedTab}
      />
      <div role="tabpanel" id={panelIds.panel} aria-labelledby={panelIds.tab} className="space-y-12 pt-4">
        {shownResults.map((result) => (
          <BookPassages key={result.book.id} result={result} />
        ))}
      </div>
    </section>
  );
}

function BookPassages({ result: { book, passages, passageCount } }: { result: BookSearchResult }) {
  const passageCountLabel = `${passageCount} ${passageCount === 1 ? "trecho" : "trechos"}`;

  return (
    <article aria-label={book.title} className="space-y-2">
      <BookHeading book={book} detail={book.author ? `${book.author} · ${passageCountLabel}` : passageCountLabel} />
      <ol className="divide-y divide-outline border-t border-outline">
        {passages.map((passage) => (
          <li key={`${passage.chapterIndex}-${passage.paragraphIndex}`}>
            <PassageResult bookId={book.id} passage={passage} />
          </li>
        ))}
      </ol>
      {passageCount > passages.length && (
        <p className="text-body-sm text-on-surface-muted">
          Mostrando os primeiros {passages.length} de {passageCount} trechos. Refine a busca para
          encontrar os demais.
        </p>
      )}
    </article>
  );
}

function BookHeading({ book, detail }: { book: BookSearchResult["book"]; detail: string | null }) {
  return (
    <div className="flex items-center gap-4 py-3">
      <div className="w-10 shrink-0">
        <BookCover coverImage={book.coverImage} title={book.title} author={book.author} />
      </div>
      <div className="min-w-0">
        <Link
          href={`/books/${book.id}`}
          className="rounded-xs font-serif text-headline-sm text-on-surface transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {book.title}
        </Link>
        {detail && <p className="text-body-sm text-on-surface-muted">{detail}</p>}
      </div>
    </div>
  );
}

function PassageResult({ bookId, passage }: { bookId: string; passage: PassageMatch }) {
  return (
    <div className="space-y-2 py-5">
      <Link
        href={`/books/${bookId}/read?chapter=${passage.chapterIndex + 1}&page=${passage.pageNumber}`}
        className="rounded-xs font-mono text-mono-sm text-on-surface-muted transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {passage.chapterTitle} · p. {passage.pageNumber}
      </Link>
      <ExcerptText excerpt={passage.excerpt} />
    </div>
  );
}

function ExcerptText({ excerpt }: { excerpt: Excerpt }) {
  return (
    <p className="font-serif text-title-md leading-relaxed text-on-surface text-pretty">
      {excerpt.startsInside && "…"}
      {excerpt.segments.map((segment, segmentIndex) =>
        segment.isMatch ? (
          <mark key={segmentIndex} className="rounded-xs bg-highlight-amber text-on-highlight">
            {segment.text}
          </mark>
        ) : (
          segment.text
        ),
      )}
      {excerpt.endsInside && "…"}
    </p>
  );
}
