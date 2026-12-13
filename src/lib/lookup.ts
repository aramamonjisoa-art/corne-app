/**
 * Book lookup: Google Books first, Open Library when Google finds nothing.
 *
 * Google Books works without a key at low volume; with
 * EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY set in .env it uses your own free quota.
 */
import type { BookCandidate } from '@/lib/types';

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY;

export type LookupSource = 'google_books' | 'open_library';
export type SearchResult = { books: BookCandidate[]; source: LookupSource | null };

/** Keeps digits (and a final X), so "978-2-07-034225-9" becomes an ISBN. */
export function normalizeIsbn(value: string): string | null {
  const clean = value.replace(/[^0-9Xx]/g, '').toUpperCase();
  if (/^97[89][0-9]{10}$/.test(clean)) return clean;
  if (/^[0-9]{9}[0-9X]$/.test(clean)) return isbn10To13(clean);
  return null;
}

function isbn10To13(isbn10: string): string {
  const core = `978${isbn10.slice(0, 9)}`;
  const sum = core.split('').reduce((acc, digit, i) => acc + Number(digit) * (i % 2 ? 3 : 1), 0);
  return core + ((10 - (sum % 10)) % 10);
}

function https(url: string | undefined | null): string | null {
  return url ? url.replace(/^http:/, 'https:') : null;
}

// Google Books ---------------------------------------------------------------

type GoogleVolume = {
  id: string;
  volumeInfo: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    description?: string;
    pageCount?: number;
    categories?: string[];
    language?: string;
    industryIdentifiers?: { type: string; identifier: string }[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
};

function fromGoogle(volume: GoogleVolume): BookCandidate | null {
  const info = volume.volumeInfo;
  if (!info.title) return null;
  const ids = info.industryIdentifiers ?? [];
  return {
    title: info.subtitle && info.title.length < 20 ? `${info.title} : ${info.subtitle}` : info.title,
    authors: info.authors ?? [],
    publisher: info.publisher ?? null,
    publishedDate: info.publishedDate ?? null,
    pageCount: info.pageCount && info.pageCount > 0 ? info.pageCount : null,
    isbn13: ids.find((i) => i.type === 'ISBN_13')?.identifier ?? null,
    isbn10: ids.find((i) => i.type === 'ISBN_10')?.identifier ?? null,
    coverUrl: https(info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail),
    description: info.description ?? null,
    genres: info.categories ?? [],
    language: info.language ?? null,
    format: 'paper',
    source: 'google_books',
    sourceId: volume.id,
  };
}

async function searchGoogle(q: string, max = 10): Promise<BookCandidate[]> {
  const params = new URLSearchParams({ q, maxResults: String(max), printType: 'books' });
  if (GOOGLE_KEY) params.set('key', GOOGLE_KEY);
  const response = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`);
  if (!response.ok) throw new Error(`Google Books ${response.status}`);
  const json = (await response.json()) as { items?: GoogleVolume[] };
  return (json.items ?? []).map(fromGoogle).filter((b): b is BookCandidate => b !== null);
}

// Open Library ---------------------------------------------------------------

type OpenLibraryDoc = {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  isbn?: string[];
  cover_i?: number;
  publisher?: string[];
  language?: string[];
};

function fromOpenLibrary(doc: OpenLibraryDoc): BookCandidate | null {
  if (!doc.title) return null;
  const isbn13 = doc.isbn?.find((i) => i.length === 13) ?? null;
  const isbn10 = doc.isbn?.find((i) => i.length === 10) ?? null;
  return {
    title: doc.title,
    authors: doc.author_name ?? [],
    publisher: doc.publisher?.[0] ?? null,
    publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : null,
    pageCount: doc.number_of_pages_median ?? null,
    isbn13,
    isbn10,
    coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
    description: null,
    genres: [],
    language: doc.language?.[0] ?? null,
    format: 'paper',
    source: 'open_library',
    sourceId: doc.key,
  };
}

async function searchOpenLibrary(q: string, max = 10): Promise<BookCandidate[]> {
  const params = new URLSearchParams({
    q,
    limit: String(max),
    fields: 'key,title,author_name,first_publish_year,number_of_pages_median,isbn,cover_i,publisher,language',
  });
  const response = await fetch(`https://openlibrary.org/search.json?${params}`);
  if (!response.ok) throw new Error(`Open Library ${response.status}`);
  const json = (await response.json()) as { docs?: OpenLibraryDoc[] };
  return (json.docs ?? []).map(fromOpenLibrary).filter((b): b is BookCandidate => b !== null);
}

type OpenLibraryEdition = {
  title?: string;
  authors?: { name: string }[];
  publishers?: { name: string }[];
  publish_date?: string;
  number_of_pages?: number;
  cover?: { medium?: string; large?: string };
  key?: string;
};

async function isbnOpenLibrary(isbn: string): Promise<BookCandidate | null> {
  const response = await fetch(
    `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
  );
  if (!response.ok) throw new Error(`Open Library ${response.status}`);
  const json = (await response.json()) as Record<string, OpenLibraryEdition>;
  const book = json[`ISBN:${isbn}`];
  if (!book?.title) return null;
  return {
    title: book.title,
    authors: book.authors?.map((a) => a.name) ?? [],
    publisher: book.publishers?.[0]?.name ?? null,
    publishedDate: book.publish_date ?? null,
    pageCount: book.number_of_pages ?? null,
    isbn13: isbn,
    isbn10: null,
    coverUrl: book.cover?.medium ?? null,
    description: null,
    genres: [],
    language: null,
    format: 'paper',
    source: 'open_library',
    sourceId: book.key ?? `isbn:${isbn}`,
  };
}

// Public API -----------------------------------------------------------------

/** Free-text search (title, author or ISBN). */
export async function searchBooks(query: string): Promise<SearchResult> {
  const q = query.trim();
  if (!q) return { books: [], source: null };

  const isbn = normalizeIsbn(q);
  if (isbn) {
    const book = await lookupIsbn(isbn);
    return { books: book ? [book] : [], source: book ? (book.source as LookupSource) : null };
  }

  try {
    const books = await searchGoogle(q);
    if (books.length) return { books, source: 'google_books' };
  } catch {
    // Quota or network trouble: fall through to Open Library.
  }
  const books = await searchOpenLibrary(q);
  return { books, source: books.length ? 'open_library' : null };
}

/** Finds one book from its ISBN (scan or typed). */
export async function lookupIsbn(isbn: string): Promise<BookCandidate | null> {
  try {
    const [book] = await searchGoogle(`isbn:${isbn}`, 1);
    if (book) return { ...book, isbn13: book.isbn13 ?? isbn };
  } catch {
    // Fall through to Open Library.
  }
  return isbnOpenLibrary(isbn);
}
