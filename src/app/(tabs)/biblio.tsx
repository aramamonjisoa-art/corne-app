import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { Cover } from '@/components/Cover';
import { Screen } from '@/components/Screen';
import { Body, Card, Empty, ErrorText, IconButton, inputStyle, Label, Loading, Pill } from '@/components/ui';
import { fetchLists, fetchReadings } from '@/lib/books';
import { plural } from '@/lib/format';
import type { ListKey, ReadingStatus, ReadingWithBook } from '@/lib/types';
import { useData } from '@/lib/useData';
import { colors, fonts, space } from '@/theme/tokens';

type Shelf =
  | { kind: 'status'; key: 'to_start' | 'reading' | 'finished' | 'abandoned' }
  | { kind: 'list'; key: 'wishlist' | 'interested' }
  | { kind: 'series' };

const STATUS_SHELVES: { key: 'to_start' | 'reading' | 'finished' | 'abandoned'; label: string; title: string; empty: string }[] = [
  { key: 'to_start', label: 'à lire', title: 'pile à lire', empty: "ta pile est vide… pour l'instant." },
  { key: 'reading', label: 'en cours', title: 'en cours', empty: 'rien sur la table de chevet.' },
  { key: 'finished', label: 'lus', title: 'lus', empty: 'ton premier livre lu apparaîtra ici.' },
  { key: 'abandoned', label: 'abandonnés', title: 'abandonnés', empty: 'aucun abandon. respect.' },
];

const LIST_SHELVES: { key: 'wishlist' | 'interested'; label: string; color: string; empty: string }[] = [
  { key: 'wishlist', label: 'wishlist', color: colors.pink, empty: "note ici les livres qui te font de l'œil." },
  { key: 'interested', label: 'intéressé', color: colors.blue, empty: 'garde ici les livres qui te tentent.' },
];

const SORTS = [
  { key: 'recent', label: 'ajout récent' },
  { key: 'title', label: 'titre' },
  { key: 'author', label: 'auteur·rice' },
] as const;

/** Statuses shown under each status shelf ("en cours" includes paused books). */
const STATUSES: Record<string, ReadingStatus[]> = {
  to_start: ['to_start'],
  reading: ['reading', 'paused'],
  finished: ['finished'],
  abandoned: ['abandoned'],
};

async function loadLibrary() {
  const [readings, lists] = await Promise.all([fetchReadings(), fetchLists()]);
  return { readings, lists };
}

/** Keeps the latest reading of each work, so a re-read book shows once. */
function latestPerWork(readings: ReadingWithBook[]): ReadingWithBook[] {
  const seen = new Set<string>();
  return readings.filter((r) => {
    const workId = r.edition.work.id;
    if (seen.has(workId)) return false;
    seen.add(workId);
    return true;
  });
}

export default function LibraryScreen() {
  const { data, error, loading } = useData(loadLibrary);
  const [shelf, setShelf] = useState<Shelf>({ kind: 'status', key: 'to_start' });
  const [sort, setSort] = useState<(typeof SORTS)[number]['key']>('recent');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const { width } = useWindowDimensions();

  const books = useMemo(() => (data ? latestPerWork(data.readings) : []), [data]);
  const listWorkIds = (key: ListKey) => new Set(data?.lists.find((l) => l.system_key === key)?.workIds ?? []);
  const seriesBooks = books.filter((r) => r.edition.work.series);
  const seriesCount = new Set(seriesBooks.map((r) => r.edition.work.series!.id)).size;

  const count = (s: Shelf) => {
    if (s.kind === 'status') return books.filter((r) => STATUSES[s.key].includes(r.status)).length;
    if (s.kind === 'list') {
      const ids = listWorkIds(s.key);
      return books.filter((r) => ids.has(r.edition.work.id)).length;
    }
    return seriesCount;
  };

  let shown: ReadingWithBook[] = [];
  if (shelf.kind === 'status') shown = books.filter((r) => STATUSES[shelf.key].includes(r.status));
  else if (shelf.kind === 'list') {
    const ids = listWorkIds(shelf.key);
    shown = books.filter((r) => ids.has(r.edition.work.id));
  } else {
    shown = [...seriesBooks].sort(
      (a, b) =>
        a.edition.work.series!.name.localeCompare(b.edition.work.series!.name) ||
        Number(a.edition.work.series_position ?? 0) - Number(b.edition.work.series_position ?? 0),
    );
  }

  const q = query.trim().toLowerCase();
  if (q) {
    // A search looks through the whole library, not just the current shelf.
    shown = books.filter(
      (r) =>
        r.edition.work.title.toLowerCase().includes(q) ||
        r.edition.work.authors.some((a) => a.toLowerCase().includes(q)),
    );
  }
  if (shelf.kind !== 'series') {
    if (sort === 'title') shown = [...shown].sort((a, b) => a.edition.work.title.localeCompare(b.edition.work.title));
    if (sort === 'author')
      shown = [...shown].sort((a, b) =>
        (a.edition.work.authors[0] ?? '').localeCompare(b.edition.work.authors[0] ?? ''),
      );
  }

  const statusShelf = shelf.kind === 'status' ? STATUS_SHELVES.find((s) => s.key === shelf.key)! : null;
  const listShelf = shelf.kind === 'list' ? LIST_SHELVES.find((s) => s.key === shelf.key)! : null;
  const title = q ? `« ${query.trim()} »` : (statusShelf?.title ?? listShelf?.label ?? 'séries');
  const emptyText = q
    ? `rien dans ta biblio pour « ${query.trim()} ».`
    : (statusShelf?.empty ?? listShelf?.empty ?? 'ajoute une série depuis la saisie à la main.');

  // Next volume of a series waiting in the pile, shown as a reminder.
  const nextInSeries = books.find((r) => r.status === 'to_start' && r.edition.work.series);

  const columnWidth = Math.floor((Math.min(width, 600) - 40 - 24) / 3);
  const coverWidth = Math.min(100, columnWidth - 4);

  return (
    <Screen
      withTabBar
      padded={false}
      top={
        <View style={styles.header}>
          <Text style={styles.h1}>ma biblio</Text>
          <IconButton
            icon={searching ? 'x' : 'search'}
            label={searching ? 'Fermer la recherche' : 'Chercher dans ma biblio'}
            onPress={() => {
              setSearching(!searching);
              setQuery('');
            }}
          />
        </View>
      }
    >
      {searching ? (
        <View style={styles.searchRow}>
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder="titre ou auteur·rice"
            placeholderTextColor={colors.inkSoft}
            style={inputStyle}
            accessibilityLabel="Chercher dans ma biblio"
          />
        </View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {STATUS_SHELVES.map((s) => (
          <Pill
            key={s.key}
            selected={shelf.kind === 'status' && shelf.key === s.key}
            onPress={() => setShelf({ kind: 'status', key: s.key })}
          >
            {s.label} <Text style={{ opacity: 0.75 }}>{data ? count({ kind: 'status', key: s.key }) : ''}</Text>
          </Pill>
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { paddingTop: 10 }]}>
        <Label style={{ fontSize: 10, alignSelf: 'center' }}>listes</Label>
        {LIST_SHELVES.map((s) => (
          <Pill
            key={s.key}
            color={s.color}
            selected={shelf.kind === 'list' && shelf.key === s.key}
            onPress={() => setShelf({ kind: 'list', key: s.key })}
          >
            {s.label} {data ? count({ kind: 'list', key: s.key }) : ''}
          </Pill>
        ))}
        <Pill color={colors.green} selected={shelf.kind === 'series'} onPress={() => setShelf({ kind: 'series' })}>
          séries {data ? seriesCount : ''}
        </Pill>
      </ScrollView>

      <View style={styles.subHeader}>
        <Body style={{ fontSize: 12 }}>
          <Text style={{ fontFamily: fonts.monoBold }}>{title}</Text> · {plural(shown.length, 'livre')}
        </Body>
        {shelf.kind !== 'series' ? (
          <Pressable
            onPress={() => setSort(SORTS[(SORTS.findIndex((s) => s.key === sort) + 1) % SORTS.length].key)}
            accessibilityRole="button"
            accessibilityLabel="Changer le tri"
          >
            <Body style={{ fontSize: 12 }}>trier : {SORTS.find((s) => s.key === sort)!.label} ▾</Body>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.body}>
        {loading && !data ? <Loading /> : null}
        {error ? <ErrorText>oups, impossible de charger : {error}</ErrorText> : null}
        {data && shown.length === 0 ? (
          <Empty
            text={emptyText}
            action={shelf.kind === 'status' && shelf.key === 'to_start' && !q ? 'scanner un livre' : undefined}
            onAction={() => router.push('/ajout/scan')}
          />
        ) : null}

        <View style={styles.grid}>
          {shown.map((r) => (
            <Pressable
              key={r.id}
              style={[styles.gridItem, { width: columnWidth }]}
              onPress={() => router.push(`/livre/${r.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${r.edition.work.title}, ${r.edition.work.authors.join(', ')}`}
            >
              <Cover title={r.edition.work.title} coverUrl={r.edition.cover_url} width={coverWidth} />
              <Text style={styles.gridText} numberOfLines={3}>
                <Text style={{ fontFamily: fonts.monoBold }}>{r.edition.work.title}</Text>
                {'\n'}
                {shelf.kind === 'series' && r.edition.work.series
                  ? `${r.edition.work.series.name}${r.edition.work.series_position ? ` · t.${Number(r.edition.work.series_position)}` : ''}`
                  : r.edition.work.authors.join(', ')}
              </Text>
            </Pressable>
          ))}
        </View>

        {nextInSeries && !q && shelf.kind === 'status' && shelf.key === 'to_start' ? (
          <Card style={styles.seriesCard} onPress={() => router.push(`/livre/${nextInSeries.id}`)}>
            <Text style={styles.seriesTag}>SÉRIE</Text>
            <Body style={{ flex: 1, fontSize: 12 }}>
              <Text style={{ fontFamily: fonts.monoBold }}>{nextInSeries.edition.work.series!.name}</Text>
              {nextInSeries.edition.work.series_position
                ? ` · tome ${Number(nextInSeries.edition.work.series_position)} dans ta pile`
                : ' · dans ta pile'}
            </Body>
            <Feather name="arrow-right" size={18} color={colors.ink} />
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  h1: { fontFamily: fonts.display, fontSize: 32, letterSpacing: -0.6, color: colors.ink },
  searchRow: { paddingHorizontal: 20, paddingTop: 10 },
  chips: { paddingHorizontal: 20, paddingTop: 14, gap: 8, alignItems: 'center' },
  subHeader: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  body: { paddingHorizontal: 20, gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 14 },
  gridItem: { gap: 6 },
  gridText: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 14, color: colors.ink },
  seriesCard: { paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  seriesTag: {
    fontFamily: fonts.monoBold,
    fontSize: 9,
    letterSpacing: 1.2,
    backgroundColor: colors.green,
    borderWidth: 1.5,
    borderColor: colors.ink,
    paddingVertical: 3,
    paddingHorizontal: 7,
    color: colors.ink,
    overflow: 'hidden',
  },
});
