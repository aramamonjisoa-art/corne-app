/**
 * Data access for the screens: every read and write to Supabase goes
 * through these functions, so the screens never build queries themselves.
 * Row level security already limits every query to the signed-in account.
 */
import { toISODate } from '@/lib/format';
import {
  cached,
  pendingReadingPatches,
  pendingSessions,
  queueReadingPatch,
  queueSession,
} from '@/lib/offline';
import { supabase } from '@/lib/supabase';
import type {
  BookCandidate,
  Edition,
  List,
  ListKey,
  Progress,
  Reading,
  ReadingSession,
  ReadingStatus,
  ReadingWithBook,
} from '@/lib/types';

const READING_WITH_BOOK = '*, edition:editions!inner(*, work:works!inner(*, series:series(*)))';

type Result = { data: unknown; error: { message: string } | null };

/** Throws on a Supabase error, otherwise returns the data. */
function check<R extends Result>(result: R): NonNullable<R['data']> {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<R['data']>;
}

/** Same as check, for queries that may find nothing (maybeSingle). */
function maybe<R extends Result>(result: R): NonNullable<R['data']> | null {
  if (result.error) throw new Error(result.error.message);
  return (result.data ?? null) as NonNullable<R['data']> | null;
}

// Readings -----------------------------------------------------------------

/** Applies changes made offline and not yet sent, so screens show them already. */
async function withPendingChanges<T extends Reading>(readings: T[]): Promise<T[]> {
  const patches = await pendingReadingPatches();
  if (!patches.size) return readings;
  return readings.map((r) => (patches.has(r.id) ? { ...r, ...patches.get(r.id) } : r));
}

/** Readings with their book, most recently changed first. */
export async function fetchReadings(statuses?: ReadingStatus[]): Promise<ReadingWithBook[]> {
  const rows = await cached(`readings:${statuses?.join(',') ?? 'all'}`, async () => {
    let query = supabase.from('readings').select(READING_WITH_BOOK).order('updated_at', { ascending: false });
    if (statuses) query = query.in('status', statuses);
    return check(await query) as unknown as ReadingWithBook[];
  });
  const merged = await withPendingChanges(rows);
  return statuses ? merged.filter((r) => statuses.includes(r.status)) : merged;
}

export async function fetchReading(id: string): Promise<ReadingWithBook> {
  const row = await cached(`reading:${id}`, async () => {
    const result = await supabase.from('readings').select(READING_WITH_BOOK).eq('id', id).single();
    return check(result) as unknown as ReadingWithBook;
  });
  return (await withPendingChanges([row]))[0];
}

/** All readings of the same work (re-reads), oldest first. */
export async function fetchReadingsOfWork(workId: string): Promise<Reading[]> {
  return cached(`work-readings:${workId}`, async () => {
    const result = await supabase
      .from('readings')
      .select('*, edition:editions!inner(work_id)')
      .eq('edition.work_id', workId)
      .order('created_at', { ascending: true });
    return check(result) as unknown as Reading[];
  });
}

/** Saves changes to a reading; without network they wait on the device. */
export async function updateReading(id: string, patch: Partial<Reading>): Promise<void> {
  await queueReadingPatch(id, patch, async () => {
    check(await supabase.from('readings').update(patch).eq('id', id));
  });
}

export async function deleteReading(id: string): Promise<void> {
  check(await supabase.from('readings').delete().eq('id', id));
}

/** Changes a status and fills in the dates that go with it. */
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

/** Starts a new reading of the same edition: a re-read. */
export async function startReread(reading: Reading): Promise<string> {
  const result = await supabase
    .from('readings')
    .insert({ edition_id: reading.edition_id, status: 'reading', started_on: toISODate() })
    .select('id')
    .single();
  return check(result).id;
}

// Sessions -----------------------------------------------------------------

const newestFirst = (a: ReadingSession, b: ReadingSession) => b.occurred_at.localeCompare(a.occurred_at);

export async function fetchSessions(readingIds: string[]): Promise<ReadingSession[]> {
  if (readingIds.length === 0) return [];
  const saved = await cached(`sessions:${[...readingIds].sort().join(',')}`, async () => {
    const result = await supabase
      .from('reading_sessions')
      .select('*')
      .in('reading_id', readingIds)
      .order('occurred_at', { ascending: false });
    return check(result);
  });
  const pending = (await pendingSessions()).filter((s) => readingIds.includes(s.reading_id));
  return pending.length ? [...pending, ...saved].sort(newestFirst) : saved;
}

export async function fetchLastSession(): Promise<ReadingSession | null> {
  const saved = await cached('last-session', async () => {
    const result = await supabase
      .from('reading_sessions')
      .select('*')
      .order('occurred_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    return maybe(result);
  });
  const pending = await pendingSessions();
  return [...pending, ...(saved ? [saved] : [])].sort(newestFirst)[0] ?? null;
}

/** Sessions from a date (YYYY-MM-DD) to now. */
export async function fetchSessionsSince(from: string, to?: string): Promise<ReadingSession[]> {
  const saved = await cached(`sessions-since:${from}:${to ?? ''}`, async () => {
    let query = supabase.from('reading_sessions').select('*').gte('occurred_at', from);
    if (to) query = query.lt('occurred_at', to);
    return check(await query);
  });
  const pending = (await pendingSessions()).filter(
    (s) => s.occurred_at >= from && (!to || s.occurred_at < to),
  );
  return [...pending, ...saved];
}

export async function addSession(session: {
  readingId: string;
  occurredAt: Date;
  pageReached: number | null;
  percentReached: number | null;
  pagesRead: number | null;
  durationMinutes: number | null;
}): Promise<void> {
  const row = {
    reading_id: session.readingId,
    occurred_at: session.occurredAt.toISOString(),
    page_reached: session.pageReached,
    percent_reached: session.percentReached,
    pages_read: session.pagesRead,
    duration_minutes: session.durationMinutes,
  };
  // Without network the session waits on the device and is sent later.
  await queueSession(row, async () => {
    check(await supabase.from('reading_sessions').insert(row));
  });
}

/** Progress of a reading from its sessions (newest first). */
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

async function findOrCreateSeries(name: string): Promise<string> {
  const existing = maybe(
    await supabase.from('series').select('id').ilike('name', name).limit(1).maybeSingle(),
  );
  if (existing) return existing.id;
  return check(await supabase.from('series').insert({ name }).select('id').single()).id;
}

/** Edition already saved for this book (same ISBN or same source id), if any. */
async function findEdition(book: BookCandidate): Promise<Edition | null> {
  if (book.isbn13) {
    const found = maybe(
      await supabase.from('editions').select('*').eq('isbn_13', book.isbn13).limit(1).maybeSingle(),
    );
    if (found) return found;
  }
  if (book.sourceId) {
    const found = maybe(
      await supabase
        .from('editions')
        .select('*')
        .eq('source', book.source)
        .eq('source_id', book.sourceId)
        .limit(1)
        .maybeSingle(),
    );
    if (found) return found;
  }
  return null;
}

/**
 * Saves a book (work + edition, reused if already there), starts a reading
 * with the chosen status and adds it to the chosen lists. Returns the reading id.
 */
export async function addBook(
  book: BookCandidate,
  status: ReadingStatus,
  lists: ListKey[] = [],
): Promise<string> {
  let edition = await findEdition(book);

  if (!edition) {
    const seriesId = book.seriesName ? await findOrCreateSeries(book.seriesName) : null;
    const work = check(
      await supabase
        .from('works')
        .insert({
          title: book.title,
          authors: book.authors,
          description: book.description,
          genres: book.genres,
          series_id: seriesId,
          series_position: book.seriesPosition ?? null,
        })
        .select('id')
        .single(),
    );
    edition = check(
      await supabase
        .from('editions')
        .insert({
          work_id: work.id,
          format: book.format,
          isbn_13: book.isbn13,
          isbn_10: book.isbn10,
          publisher: book.publisher,
          published_date: book.publishedDate,
          language: book.language,
          page_count: book.pageCount,
          cover_url: book.coverUrl,
          source: book.source,
          source_id: book.sourceId,
        })
        .select('*')
        .single(),
    );
  }

  const today = toISODate();
  const reading = check(
    await supabase
      .from('readings')
      .insert({
        edition_id: edition.id,
        status,
        started_on: status === 'reading' ? today : null,
        finished_on: status === 'finished' ? today : null,
      })
      .select('id')
      .single(),
  );

  if (status === 'to_start') lists = Array.from(new Set<ListKey>([...lists, 'tbr']));
  if (lists.length) await addToLists(edition.work_id, lists);
  return reading.id;
}

/** ISBNs and source ids already in the library, to flag search results. */
export async function fetchOwnedKeys(): Promise<Set<string>> {
  const rows = check(await supabase.from('editions').select('isbn_13, source, source_id'));
  const keys = new Set<string>();
  for (const row of rows) {
    if (row.isbn_13) keys.add(`isbn:${row.isbn_13}`);
    if (row.source_id) keys.add(`${row.source}:${row.source_id}`);
  }
  return keys;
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
  const rows = await cached('lists', async () => {
    const result = await supabase.from('lists').select('*, list_items(work_id)').order('position');
    return check(result) as unknown as (List & { list_items: { work_id: string }[] })[];
  });
  return rows.map(({ list_items, ...list }) => ({ ...list, workIds: list_items.map((i) => i.work_id) }));
}

export async function addToLists(workId: string, keys: ListKey[]): Promise<void> {
  const lists = check(await supabase.from('lists').select('id, system_key').in('system_key', keys));
  if (lists.length === 0) return;
  check(
    await supabase
      .from('list_items')
      .upsert(lists.map((l) => ({ list_id: l.id, work_id: workId })), { ignoreDuplicates: true }),
  );
}

export async function removeFromList(workId: string, key: ListKey): Promise<void> {
  const list = maybe(await supabase.from('lists').select('id').eq('system_key', key).maybeSingle());
  if (!list) return;
  check(await supabase.from('list_items').delete().eq('list_id', list.id).eq('work_id', workId));
}

// Yearly goal --------------------------------------------------------------

export async function fetchGoal(year: number): Promise<number | null> {
  return cached(`goal:${year}`, async () => {
    const result = await supabase.from('reading_goals').select('target_books').eq('year', year).maybeSingle();
    return maybe(result)?.target_books ?? null;
  });
}

export async function saveGoal(year: number, target: number): Promise<void> {
  check(
    await supabase
      .from('reading_goals')
      .upsert({ year, target_books: target }, { onConflict: 'user_id,year' }),
  );
}

/** Readings finished during a year, with their book. */
export async function fetchFinishedIn(year: number): Promise<ReadingWithBook[]> {
  const rows = await cached(`finished:${year}`, async () => {
    const result = await supabase
      .from('readings')
      .select(READING_WITH_BOOK)
      .eq('status', 'finished')
      .gte('finished_on', `${year}-01-01`)
      .lte('finished_on', `${year}-12-31`)
      .order('finished_on', { ascending: true });
    return check(result) as unknown as ReadingWithBook[];
  });
  return withPendingChanges(rows);
}

/** Years with at least one finished book, newest first, always including this year. */
export async function fetchActiveYears(): Promise<number[]> {
  const rows = await cached('finished-dates', async () =>
    check(
      await supabase.from('readings').select('finished_on').eq('status', 'finished').not('finished_on', 'is', null),
    ),
  );
  const years = new Set<number>([new Date().getFullYear()]);
  for (const row of rows) if (row.finished_on) years.add(Number(row.finished_on.slice(0, 4)));
  return Array.from(years).sort((a, b) => b - a);
}

// Export -------------------------------------------------------------------

/** Everything in the account, table by table, for the JSON export. */
export async function exportAll() {
  const [works, editions, readings, sessions, lists, listItems, series, goals] = await Promise.all([
    supabase.from('works').select('*'),
    supabase.from('editions').select('*'),
    supabase.from('readings').select('*'),
    supabase.from('reading_sessions').select('*'),
    supabase.from('lists').select('*'),
    supabase.from('list_items').select('*'),
    supabase.from('series').select('*'),
    supabase.from('reading_goals').select('*'),
  ]);
  return {
    exported_at: new Date().toISOString(),
    works: check(works),
    editions: check(editions),
    readings: check(readings),
    reading_sessions: check(sessions),
    lists: check(lists),
    list_items: check(listItems),
    series: check(series),
    reading_goals: check(goals),
  };
}

/** One line per reading, readable in a spreadsheet. */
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
      work.title,
      work.authors.join(' & '),
      work.series?.name,
      work.series_position,
      edition.isbn_13,
      edition.publisher,
      edition.page_count,
      edition.format,
      r.status,
      r.started_on,
      r.finished_on,
      r.rating != null ? r.rating / 4 : '',
      r.is_favorite ? 'oui' : '',
      r.review,
      r.review_spoiler,
    ]
      .map(escape)
      .join(',');
  });
  return [header.join(','), ...lines].join('\n');
}
