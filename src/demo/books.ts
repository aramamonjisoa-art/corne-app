/**
 * Demo version of src/lib/books.ts: the same functions, answered from an
 * in-memory library of made-up books (src/demo/data.ts). Changes made while
 * clicking around last until the page is reloaded.
 */
import { buildDemoTables, addCatalogueBook, CATALOGUE } from '@/demo/data';
import { toISODate } from '@/lib/format';
import type {
  BookCandidate,
  List,
  ListKey,
  Progress,
  Reading,
  ReadingSession,
  ReadingStatus,
  ReadingWithBook,
} from '@/lib/types';

const db = buildDemoTables();
const USER = 'demo-user';

let counter = 0;
const newId = (prefix: string) => `${prefix}-new-${++counter}`;
const now = () => new Date().toISOString();
/** A short pause, so loading states look like the real app. */
const tick = <T>(value: T, ms = 120) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(JSON.parse(JSON.stringify(value)) as T), ms));

function withBook(reading: Reading): ReadingWithBook {
  const edition = db.editions.find((e) => e.id === reading.edition_id)!;
  const work = db.works.find((w) => w.id === edition.work_id)!;
  const series = work.series_id ? (db.series.find((s) => s.id === work.series_id) ?? null) : null;
  return { ...reading, edition: { ...edition, work: { ...work, series } } };
}

const byUpdatedDesc = (a: Reading, b: Reading) => b.updated_at.localeCompare(a.updated_at);
const newestFirst = (a: ReadingSession, b: ReadingSession) => b.occurred_at.localeCompare(a.occurred_at);

// Readings -----------------------------------------------------------------

export async function fetchReadings(statuses?: ReadingStatus[]): Promise<ReadingWithBook[]> {
  const rows = db.readings.filter((r) => !statuses || statuses.includes(r.status)).sort(byUpdatedDesc);
  return tick(rows.map(withBook));
}

export async function fetchReading(id: string): Promise<ReadingWithBook> {
  const reading = db.readings.find((r) => r.id === id);
  if (!reading) throw new Error('ce livre n’existe plus dans la démo.');
  return tick(withBook(reading));
}

export async function fetchReadingsOfWork(workId: string): Promise<Reading[]> {
  const editionIds = new Set(db.editions.filter((e) => e.work_id === workId).map((e) => e.id));
  const rows = db.readings
    .filter((r) => editionIds.has(r.edition_id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  return tick(rows);
}

export async function updateReading(id: string, patch: Partial<Reading>): Promise<void> {
  const reading = db.readings.find((r) => r.id === id);
  if (reading) Object.assign(reading, patch, { updated_at: now() });
  await tick(null);
}

export async function deleteReading(id: string): Promise<void> {
  db.readings = db.readings.filter((r) => r.id !== id);
  db.sessions = db.sessions.filter((s) => s.reading_id !== id);
  await tick(null);
}

export async function setStatus(reading: Reading, status: ReadingStatus): Promise<void> {
  const today = toISODate();
  const patch: Partial<Reading> = { status };
  if (status === 'reading' && !reading.started_on) patch.started_on = today;
  if (status === 'finished') {
    patch.finished_on = reading.finished_on ?? today;
    if (reading.started_on && reading.started_on > patch.finished_on) patch.started_on = patch.finished_on;
  }
  if (status !== 'finished') patch.finished_on = null;
  await updateReading(reading.id, patch);
}

function insertReading(editionId: string, fields: Partial<Reading>): Reading {
  const stamp = now();
  const reading: Reading = {
    id: newId('reading'),
    edition_id: editionId,
    user_id: USER,
    status: 'to_start',
    started_on: null,
    finished_on: null,
    rating: null,
    rating_details: {},
    review: null,
    review_spoiler: null,
    is_favorite: false,
    abandon_reason: null,
    created_at: stamp,
    updated_at: stamp,
    ...fields,
  };
  db.readings.push(reading);
  return reading;
}

export async function startReread(reading: Reading): Promise<string> {
  const created = insertReading(reading.edition_id, { status: 'reading', started_on: toISODate() });
  return tick(created.id);
}

// Sessions -----------------------------------------------------------------

export async function fetchSessions(readingIds: string[]): Promise<ReadingSession[]> {
  return tick(db.sessions.filter((s) => readingIds.includes(s.reading_id)).sort(newestFirst));
}

export async function fetchLastSession(): Promise<ReadingSession | null> {
  return tick([...db.sessions].sort(newestFirst)[0] ?? null);
}

export async function fetchSessionsSince(from: string, to?: string): Promise<ReadingSession[]> {
  const start = new Date(from).getTime();
  const end = to ? new Date(to).getTime() : Infinity;
  return tick(
    db.sessions.filter((s) => {
      const at = new Date(s.occurred_at).getTime();
      return at >= start && at < end;
    }),
  );
}

export async function addSession(session: {
  readingId: string;
  occurredAt: Date;
  pageReached: number | null;
  percentReached: number | null;
  pagesRead: number | null;
  durationMinutes: number | null;
}): Promise<void> {
  db.sessions.push({
    id: newId('session'),
    reading_id: session.readingId,
    occurred_at: session.occurredAt.toISOString(),
    page_reached: session.pageReached,
    percent_reached: session.percentReached,
    pages_read: session.pagesRead,
    duration_minutes: session.durationMinutes,
    user_id: USER,
    created_at: now(),
  });
  const reading = db.readings.find((r) => r.id === session.readingId);
  if (reading) reading.updated_at = now();
  await tick(null);
}

export function progressOf(pageCount: number | null, sessions: ReadingSession[]): Progress {
  const last = sessions[0];
  if (!last) return { page: null, percent: 0 };
  if (last.page_reached != null) {
    const percent = pageCount ? Math.min(100, (last.page_reached / pageCount) * 100) : 0;
    return { page: last.page_reached, percent };
  }
  return { page: null, percent: Number(last.percent_reached ?? 0) };
}

// Adding books -------------------------------------------------------------

/** Saves a book found in the demo catalogue, or typed by hand. */
function saveEdition(book: BookCandidate) {
  const known = CATALOGUE.find((b) => book.isbn13 && b.isbn13 === book.isbn13);
  if (known) return addCatalogueBook(db, known);
  const existing = db.editions.find(
    (e) => (book.isbn13 && e.isbn_13 === book.isbn13) || (book.sourceId && e.source_id === book.sourceId),
  );
  if (existing) return existing;

  const stamp = now();
  let seriesId: string | null = null;
  if (book.seriesName) {
    let series = db.series.find((s) => s.name.toLowerCase() === book.seriesName!.toLowerCase());
    if (!series) {
      series = { id: newId('series'), name: book.seriesName, user_id: USER, created_at: stamp, updated_at: stamp };
      db.series.push(series);
    }
    seriesId = series.id;
  }
  const workId = newId('work');
  db.works.push({
    id: workId,
    title: book.title,
    authors: book.authors,
    description: book.description,
    genres: book.genres,
    series_id: seriesId,
    series_position: book.seriesPosition ?? null,
    user_id: USER,
    created_at: stamp,
    updated_at: stamp,
  });
  const edition = {
    id: newId('edition'),
    work_id: workId,
    format: book.format,
    isbn_13: book.isbn13,
    isbn_10: book.isbn10,
    publisher: book.publisher,
    published_date: book.publishedDate,
    language: book.language,
    page_count: book.pageCount,
    duration_minutes: null,
    cover_url: book.coverUrl,
    source: book.source,
    source_id: book.sourceId,
    user_id: USER,
    created_at: stamp,
    updated_at: stamp,
  };
  db.editions.push(edition);
  return edition;
}

export async function addBook(book: BookCandidate, status: ReadingStatus, lists: ListKey[] = []): Promise<string> {
  const edition = saveEdition(book);
  const today = toISODate();
  const reading = insertReading(edition.id, {
    status,
    started_on: status === 'reading' ? today : null,
    finished_on: status === 'finished' ? today : null,
  });
  if (status === 'to_start') lists = Array.from(new Set<ListKey>([...lists, 'tbr']));
  if (lists.length) await addToLists(edition.work_id, lists);
  return tick(reading.id);
}

export async function fetchOwnedKeys(): Promise<Set<string>> {
  const keys = new Set<string>();
  const owned = new Set(db.readings.map((r) => r.edition_id));
  for (const row of db.editions.filter((e) => owned.has(e.id))) {
    if (row.isbn_13) keys.add(`isbn:${row.isbn_13}`);
    if (row.source_id) keys.add(`${row.source}:${row.source_id}`);
  }
  return tick(null).then(() => keys);
}

export function ownedKey(book: BookCandidate): string[] {
  const keys: string[] = [];
  if (book.isbn13) keys.push(`isbn:${book.isbn13}`);
  if (book.sourceId) keys.push(`${book.source}:${book.sourceId}`);
  return keys;
}

// Lists --------------------------------------------------------------------

export type ListWithWorks = List & { workIds: string[] };

export async function fetchLists(): Promise<ListWithWorks[]> {
  const lists = [...db.lists].sort((a, b) => a.position - b.position);
  return tick(
    lists.map((list) => ({
      ...list,
      workIds: db.listItems.filter((i) => i.list_id === list.id).map((i) => i.work_id),
    })),
  );
}

export async function addToLists(workId: string, keys: ListKey[]): Promise<void> {
  for (const list of db.lists.filter((l) => keys.includes(l.system_key as ListKey))) {
    if (!db.listItems.some((i) => i.list_id === list.id && i.work_id === workId)) {
      db.listItems.push({ list_id: list.id, work_id: workId });
    }
  }
  await tick(null);
}

export async function removeFromList(workId: string, key: ListKey): Promise<void> {
  const list = db.lists.find((l) => l.system_key === key);
  if (list) db.listItems = db.listItems.filter((i) => !(i.list_id === list.id && i.work_id === workId));
  await tick(null);
}

// Yearly goal --------------------------------------------------------------

export async function fetchGoal(year: number): Promise<number | null> {
  return tick(db.goals.find((g) => g.year === year)?.target_books ?? null);
}

export async function saveGoal(year: number, target: number): Promise<void> {
  const goal = db.goals.find((g) => g.year === year);
  if (goal) goal.target_books = target;
  else db.goals.push({ id: newId('goal'), year, target_books: target, user_id: USER, created_at: now(), updated_at: now() });
  await tick(null);
}

export async function fetchFinishedIn(year: number): Promise<ReadingWithBook[]> {
  const rows = db.readings
    .filter((r) => r.status === 'finished' && r.finished_on?.startsWith(`${year}-`))
    .sort((a, b) => a.finished_on!.localeCompare(b.finished_on!));
  return tick(rows.map(withBook));
}

export async function fetchActiveYears(): Promise<number[]> {
  const years = new Set<number>([new Date().getFullYear()]);
  for (const r of db.readings) if (r.status === 'finished' && r.finished_on) years.add(Number(r.finished_on.slice(0, 4)));
  return tick(Array.from(years).sort((a, b) => b - a));
}

// Export -------------------------------------------------------------------

export async function exportAll() {
  return tick({
    exported_at: now(),
    works: db.works,
    editions: db.editions,
    readings: db.readings,
    reading_sessions: db.sessions,
    lists: db.lists,
    list_items: db.listItems,
    series: db.series,
    reading_goals: db.goals,
  });
}

export async function exportCsv(): Promise<string> {
  const readings = await fetchReadings();
  const header = [
    'titre', 'auteurs', 'série', 'tome', 'isbn13', 'éditeur', 'pages', 'format',
    'statut', 'commencé le', 'terminé le', 'note (sur 5)', 'coup de cœur', 'avis', 'spoiler',
  ];
  const escape = (value: unknown) => {
    const text = value == null ? '' : String(value);
    return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = readings.map((r) => {
    const { edition } = r;
    const { work } = edition;
    return [
      work.title, work.authors.join(' & '), work.series?.name, work.series_position, edition.isbn_13,
      edition.publisher, edition.page_count, edition.format, r.status, r.started_on, r.finished_on,
      r.rating != null ? r.rating / 4 : '', r.is_favorite ? 'oui' : '', r.review, r.review_spoiler,
    ]
      .map(escape)
      .join(',');
  });
  return [header.join(','), ...lines].join('\n');
}
