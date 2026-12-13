/**
 * Goodreads import: reads the CSV from "My Books → Import and export →
 * Export Library" and saves each book as a work, an edition and a reading.
 *
 * Books already in Corne (same ISBN, or already imported from the same
 * Goodreads id) are skipped, so the import can be run again safely.
 */
import { lookupIsbn } from '@/lib/lookup';
import { supabase } from '@/lib/supabase';
import type { EditionFormat, ReadingStatus } from '@/lib/types';

/** One book of the Goodreads export, cleaned up. */
export type GoodreadsBook = {
  goodreadsId: string;
  title: string;
  authors: string[];
  seriesName: string | null;
  seriesPosition: number | null;
  isbn13: string | null;
  isbn10: string | null;
  publisher: string | null;
  publishedYear: string | null;
  pageCount: number | null;
  format: EditionFormat;
  status: ReadingStatus;
  /** 0 to 20 (quarter stars); Goodreads only has whole stars. */
  rating: number | null;
  finishedOn: string | null;
  addedOn: string | null;
  review: string | null;
  /** Other Goodreads shelves that match a Corne list. */
  lists: ('wishlist' | 'interested')[];
};

// CSV ------------------------------------------------------------------------

/** RFC 4180 CSV parser: quoted fields, doubled quotes, line breaks in quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const input = text.replace(/^﻿/, '');

  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== '')) rows.push(row);
  return rows;
}

// Mapping --------------------------------------------------------------------

/** Goodreads writes ISBNs as ="9782070342259". */
function cleanIsbn(value: string | undefined): string | null {
  const digits = (value ?? '').replace(/[^0-9X]/gi, '').toUpperCase();
  return digits.length === 10 || digits.length === 13 ? digits : null;
}

/** "2023/05/14" → "2023-05-14" */
function cleanDate(value: string | undefined): string | null {
  const m = (value ?? '').match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (!m) return null;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

/** "La Mémoire de Babel (La Passe-miroir, #3)" → title + series + volume. */
export function splitSeries(raw: string): { title: string; series: string | null; position: number | null } {
  const m = raw.match(/^(.*?)\s*\(([^()]+?),?\s*#(\d+(?:\.\d+)?)[^()]*\)\s*$/);
  if (!m) return { title: raw.trim(), series: null, position: null };
  return { title: m[1].trim(), series: m[2].trim(), position: Number(m[3]) };
}

function cleanReview(value: string | undefined): string | null {
  const text = (value ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
  return text || null;
}

const STATUS_BY_SHELF: Record<string, ReadingStatus> = {
  read: 'finished',
  'currently-reading': 'reading',
  'to-read': 'to_start',
};

function formatOf(binding: string): EditionFormat {
  const b = binding.toLowerCase();
  if (b.includes('kindle') || b.includes('ebook') || b.includes('numérique')) return 'ebook';
  if (b.includes('audio')) return 'audio';
  return 'paper';
}

/** Reads the CSV text and returns the books, or throws if it isn't a Goodreads export. */
export function parseGoodreadsCsv(text: string): GoodreadsBook[] {
  const [header, ...rows] = parseCsv(text);
  if (!header) throw new Error('le fichier est vide.');
  const col = (name: string) => header.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
  const idx = {
    id: col('Book Id'),
    title: col('Title'),
    author: col('Author'),
    additional: col('Additional Authors'),
    isbn: col('ISBN'),
    isbn13: col('ISBN13'),
    rating: col('My Rating'),
    publisher: col('Publisher'),
    binding: col('Binding'),
    pages: col('Number of Pages'),
    year: col('Original Publication Year'),
    yearEdition: col('Year Published'),
    dateRead: col('Date Read'),
    dateAdded: col('Date Added'),
    shelves: col('Bookshelves'),
    shelf: col('Exclusive Shelf'),
    review: col('My Review'),
  };
  if (idx.title < 0 || idx.shelf < 0) {
    throw new Error("ce fichier ne ressemble pas à un export Goodreads (colonnes « Title » et « Exclusive Shelf » introuvables).");
  }

  return rows
    .map((r): GoodreadsBook | null => {
      const get = (i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
      const rawTitle = get(idx.title);
      if (!rawTitle) return null;
      const { title, series, position } = splitSeries(rawTitle);
      const authors = [get(idx.author), ...get(idx.additional).split(',')]
        .map((a) => a.trim())
        .filter(Boolean);
      const shelf = get(idx.shelf);
      const status = STATUS_BY_SHELF[shelf] ?? 'to_start';
      const stars = Number(get(idx.rating));
      const shelves = get(idx.shelves).toLowerCase();
      const lists: GoodreadsBook['lists'] = [];
      if (/wish|envie/.test(shelves)) lists.push('wishlist');
      if (/interest|intéress/.test(shelves)) lists.push('interested');
      const pages = Number(get(idx.pages));
      const isbn13 = cleanIsbn(get(idx.isbn13));
      const isbn10 = cleanIsbn(get(idx.isbn));
      return {
        goodreadsId: get(idx.id) || rawTitle,
        title,
        authors: Array.from(new Set(authors)),
        seriesName: series,
        seriesPosition: position,
        isbn13: isbn13?.length === 13 ? isbn13 : null,
        isbn10: isbn10?.length === 10 ? isbn10 : null,
        publisher: get(idx.publisher) || null,
        publishedYear: get(idx.year) || get(idx.yearEdition) || null,
        pageCount: Number.isInteger(pages) && pages > 0 ? pages : null,
        format: formatOf(get(idx.binding)),
        status,
        rating: stars > 0 ? Math.min(20, stars * 4) : null,
        finishedOn: status === 'finished' ? cleanDate(get(idx.dateRead)) : null,
        addedOn: cleanDate(get(idx.dateAdded)),
        review: cleanReview(get(idx.review)),
        lists,
      };
    })
    .filter((b): b is GoodreadsBook => b !== null);
}

// Import ---------------------------------------------------------------------

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

/** Splits the books into new ones and ones already in the library. */
export async function findDuplicates(books: GoodreadsBook[]) {
  const { data, error } = await supabase.from('editions').select('isbn_13, source, source_id');
  fail(error);
  const isbns = new Set((data ?? []).map((e) => e.isbn_13).filter(Boolean));
  const imported = new Set(
    (data ?? []).filter((e) => e.source === 'goodreads_import').map((e) => e.source_id),
  );
  const fresh: GoodreadsBook[] = [];
  const duplicates: GoodreadsBook[] = [];
  for (const book of books) {
    const dup = imported.has(book.goodreadsId) || (book.isbn13 != null && isbns.has(book.isbn13));
    (dup ? duplicates : fresh).push(book);
  }
  return { fresh, duplicates };
}

/**
 * Saves the books by batches of 50 (series, works, editions, readings,
 * list items). Ids are made here so rows can be linked without waiting
 * for each insert. Calls onProgress with the number of books saved.
 */
export async function importBooks(books: GoodreadsBook[], onProgress: (done: number) => void) {
  // Series: reuse the ones already in Corne, create the others.
  const names = Array.from(new Set(books.map((b) => b.seriesName).filter((n): n is string => !!n)));
  const seriesIds = new Map<string, string>();
  if (names.length) {
    const { data, error } = await supabase.from('series').select('id, name');
    fail(error);
    for (const s of data ?? []) seriesIds.set(s.name.toLowerCase(), s.id);
    const missing = names.filter((n) => !seriesIds.has(n.toLowerCase()));
    const rows = missing.map((name) => ({ id: uuid(), name }));
    for (const part of chunks(rows, 100)) fail((await supabase.from('series').insert(part)).error);
    rows.forEach((r) => seriesIds.set(r.name.toLowerCase(), r.id));
  }

  const { data: lists, error: listError } = await supabase.from('lists').select('id, system_key');
  fail(listError);
  const listId = (key: string) => lists?.find((l) => l.system_key === key)?.id;

  let done = 0;
  for (const part of chunks(books, 50)) {
    const rows = part.map((book) => ({ book, workId: uuid(), editionId: uuid() }));

    fail(
      (
        await supabase.from('works').insert(
          rows.map(({ book, workId }) => ({
            id: workId,
            title: book.title,
            authors: book.authors,
            series_id: book.seriesName ? (seriesIds.get(book.seriesName.toLowerCase()) ?? null) : null,
            series_position: book.seriesPosition,
          })),
        )
      ).error,
    );
    fail(
      (
        await supabase.from('editions').insert(
          rows.map(({ book, workId, editionId }) => ({
            id: editionId,
            work_id: workId,
            format: book.format,
            isbn_13: book.isbn13,
            isbn_10: book.isbn10,
            publisher: book.publisher,
            published_date: book.publishedYear,
            page_count: book.pageCount,
            source: 'goodreads_import' as const,
            source_id: book.goodreadsId,
          })),
        )
      ).error,
    );
    fail(
      (
        await supabase.from('readings').insert(
          rows.map(({ book, editionId }) => ({
            edition_id: editionId,
            status: book.status,
            started_on: book.status === 'reading' ? book.addedOn : null,
            finished_on: book.finishedOn,
            rating: book.rating,
            review: book.review,
          })),
        )
      ).error,
    );

    const items = rows.flatMap(({ book, workId }) => {
      const keys: string[] = [...book.lists];
      if (book.status === 'to_start') keys.push('tbr');
      return keys
        .map((k) => listId(k))
        .filter((id): id is string => !!id)
        .map((id) => ({ list_id: id, work_id: workId }));
    });
    if (items.length) fail((await supabase.from('list_items').insert(items)).error);

    done += part.length;
    onProgress(done);
  }
}

/**
 * Fills in missing covers from Google Books / Open Library, one book at a
 * time (gentle on the APIs). Stops early when `shouldStop` returns true.
 */
export async function fillCovers(
  onProgress: (done: number, total: number) => void,
  shouldStop: () => boolean,
): Promise<number> {
  const { data, error } = await supabase
    .from('editions')
    .select('id, isbn_13')
    .is('cover_url', null)
    .not('isbn_13', 'is', null);
  fail(error);
  const editions = data ?? [];
  let found = 0;
  for (let i = 0; i < editions.length; i++) {
    if (shouldStop()) break;
    const edition = editions[i];
    try {
      const book = await lookupIsbn(edition.isbn_13!);
      if (book?.coverUrl) {
        await supabase.from('editions').update({ cover_url: book.coverUrl }).eq('id', edition.id);
        found++;
      }
    } catch {
      // Skip this one; the next run will try again.
    }
    onProgress(i + 1, editions.length);
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  return found;
}
