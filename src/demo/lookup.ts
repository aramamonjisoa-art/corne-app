/**
 * Demo version of src/lib/lookup.ts: searches and ISBN scans look in the
 * demo's own made-up catalogue instead of calling Google Books.
 */
import { CATALOGUE, DemoBook } from '@/demo/data';
import type { BookCandidate } from '@/lib/types';

export type LookupSource = 'google_books' | 'open_library';
export type SearchResult = { books: BookCandidate[]; source: LookupSource | null };

/** Same as in src/lib/lookup.ts (copied so the demo bundle never includes the API calls). */
export function normalizeIsbn(value: string): string | null {
  const clean = value.replace(/[^0-9Xx]/g, '').toUpperCase();
  if (/^97[89][0-9]{10}$/.test(clean)) return clean;
  if (/^[0-9]{9}[0-9X]$/.test(clean)) {
    const core = `978${clean.slice(0, 9)}`;
    const sum = core.split('').reduce((acc, digit, i) => acc + Number(digit) * (i % 2 ? 3 : 1), 0);
    return core + ((10 - (sum % 10)) % 10);
  }
  return null;
}

const plain = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function toCandidate(book: DemoBook): BookCandidate {
  return {
    title: book.title,
    authors: book.authors,
    publisher: book.publisher,
    publishedDate: String(book.year),
    pageCount: book.pages,
    isbn13: book.isbn13,
    isbn10: null,
    coverUrl: book.color ? `corne:${book.color}` : null,
    description: book.description,
    genres: book.genres,
    language: 'fr',
    format: book.format ?? 'paper',
    source: 'manual',
    sourceId: `demo:${book.key}`,
    seriesName: book.series?.[0] ?? null,
    seriesPosition: book.series?.[1] ?? null,
  };
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 300));

export async function searchBooks(query: string): Promise<SearchResult> {
  const q = plain(query.trim());
  if (!q) return { books: [], source: null };
  await pause();
  const isbn = normalizeIsbn(query);
  const books = CATALOGUE.filter((b) =>
    isbn ? b.isbn13 === isbn : q.split(/\s+/).every((word) => plain(`${b.title} ${b.authors.join(' ')} ${b.genres.join(' ')}`).includes(word)),
  ).map(toCandidate);
  return { books, source: null };
}

export async function lookupIsbn(isbn: string): Promise<BookCandidate | null> {
  await pause();
  const book = CATALOGUE.find((b) => b.isbn13 === isbn);
  return book ? toCandidate(book) : null;
}
