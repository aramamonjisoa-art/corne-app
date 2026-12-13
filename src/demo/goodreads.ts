/**
 * Demo version of src/lib/goodreads.ts: the CSV is read exactly as in the
 * real app, then the books go into the demo's in-memory library.
 */
import { addBook, fetchOwnedKeys, fetchReadings, updateReading } from '@/demo/books';
import type { BookCandidate } from '@/lib/types';

import type { GoodreadsBook } from '../lib/goodreads';

export type { GoodreadsBook };
export { parseCsv, parseGoodreadsCsv, splitSeries } from '../lib/goodreads';

export async function findDuplicates(books: GoodreadsBook[]) {
  const owned = await fetchOwnedKeys();
  const fresh: GoodreadsBook[] = [];
  const duplicates: GoodreadsBook[] = [];
  for (const book of books) {
    const dup = owned.has(`goodreads_import:${book.goodreadsId}`) || (book.isbn13 != null && owned.has(`isbn:${book.isbn13}`));
    (dup ? duplicates : fresh).push(book);
  }
  return { fresh, duplicates };
}

export async function importBooks(books: GoodreadsBook[], onProgress: (done: number) => void) {
  let done = 0;
  for (const book of books) {
    const candidate: BookCandidate = {
      title: book.title,
      authors: book.authors,
      publisher: book.publisher,
      publishedDate: book.publishedYear,
      pageCount: book.pageCount,
      isbn13: book.isbn13,
      isbn10: book.isbn10,
      coverUrl: null,
      description: null,
      genres: [],
      language: null,
      format: book.format,
      source: 'goodreads_import',
      sourceId: book.goodreadsId,
      seriesName: book.seriesName,
      seriesPosition: book.seriesPosition,
    };
    const id = await addBook(candidate, book.status, book.lists);
    await updateReading(id, {
      started_on: book.status === 'reading' ? book.addedOn : null,
      finished_on: book.finishedOn,
      rating: book.rating,
      review: book.review,
    });
    done++;
    if (done % 10 === 0 || done === books.length) onProgress(done);
  }
}

/** The demo has no cover service: it just walks through the books without one. */
export async function fillCovers(
  onProgress: (done: number, total: number) => void,
  shouldStop: () => boolean,
): Promise<number> {
  const missing = (await fetchReadings()).filter((r) => !r.edition.cover_url).slice(0, 8);
  for (let i = 0; i < missing.length; i++) {
    if (shouldStop()) break;
    onProgress(i + 1, missing.length);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return 0;
}
