import type { Database } from '@/lib/database.types';

type Tables = Database['public']['Tables'];

export type Work = Tables['works']['Row'];
export type Edition = Tables['editions']['Row'];
export type Reading = Tables['readings']['Row'];
export type ReadingSession = Tables['reading_sessions']['Row'];
export type Series = Tables['series']['Row'];
export type List = Tables['lists']['Row'];
export type ReadingGoal = Tables['reading_goals']['Row'];

export type ReadingStatus = Database['public']['Enums']['reading_status'];
export type EditionFormat = Database['public']['Enums']['edition_format'];
export type BookSource = Database['public']['Enums']['book_source'];
export type ListKey = 'interested' | 'tbr' | 'wishlist';

/** A reading with its edition, work and series, as most screens need it. */
export type ReadingWithBook = Reading & {
  edition: Edition & { work: Work & { series: Series | null } };
};

/** A book found by a search, a scan or typed by hand, before it is saved. */
export type BookCandidate = {
  title: string;
  authors: string[];
  publisher: string | null;
  publishedDate: string | null;
  pageCount: number | null;
  isbn13: string | null;
  isbn10: string | null;
  coverUrl: string | null;
  description: string | null;
  genres: string[];
  language: string | null;
  format: EditionFormat;
  source: BookSource;
  sourceId: string | null;
  seriesName?: string | null;
  seriesPosition?: number | null;
};

/** Where a reading stands, from its latest session. */
export type Progress = {
  page: number | null;
  percent: number;
};
