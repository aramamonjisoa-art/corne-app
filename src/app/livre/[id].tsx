import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Cover } from '@/components/Cover';
import { Cherries, Ticker } from '@/components/Decor';
import { Screen } from '@/components/Screen';
import { Stars } from '@/components/Stars';
import {
  Body,
  Button,
  Card,
  ErrorText,
  Header,
  IconButton,
  Label,
  Loading,
  Pill,
  Sticker,
  TextLink,
} from '@/components/ui';
import {
  deleteReading,
  fetchReading,
  fetchReadingsOfWork,
  fetchSessions,
  progressOf,
  setStatus,
  startReread,
} from '@/lib/books';
import { daysBetween, formatRating, plural, shortDate } from '@/lib/format';
import type { ReadingStatus } from '@/lib/types';
import { useData } from '@/lib/useData';
import { colors, fonts, space } from '@/theme/tokens';

const STATUS_LABELS: Record<ReadingStatus, { label: string; color: string }> = {
  to_start: { label: 'pile à lire', color: colors.pink },
  reading: { label: 'en cours', color: colors.blue },
  paused: { label: 'en pause', color: colors.card },
  abandoned: { label: 'abandonné', color: colors.card },
  finished: { label: 'terminé', color: colors.green },
};

async function loadBook(id: string) {
  const reading = await fetchReading(id);
  const [sessions, allReadings] = await Promise.all([
    fetchSessions([id]),
    fetchReadingsOfWork(reading.edition.work.id),
  ]);
  return { reading, sessions, allReadings };
}

/** Book page: details, rating, review with hidden spoiler, re-reads. */
export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload } = useData(() => loadBook(id), [id]);
  const [revealed, setRevealed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/biblio'));

  if (!data) {
    return (
      <Screen top={<Header left={<IconButton icon="arrow-left" label="Retour" onPress={back} />} label="fiche livre" />}>
        {loading ? <Loading /> : null}
        {error ? <ErrorText>oups, impossible de charger ce livre : {error}</ErrorText> : null}
      </Screen>
    );
  }

  const { reading, sessions, allReadings } = data;
  const { work, ...edition } = reading.edition;
  const status = STATUS_LABELS[reading.status];
  const progress = progressOf(edition.page_count, sessions);
  const readingNumber = allReadings.findIndex((r) => r.id === reading.id) + 1;
  const days =
    reading.started_on && reading.finished_on ? daysBetween(reading.started_on, reading.finished_on) : null;

  const changeStatus = async (next: ReadingStatus) => {
    setBusy(true);
    try {
      await setStatus(reading, next);
      setEditing(false);
      if (next === 'finished') router.push(`/termine/${reading.id}`);
      else reload();
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    await deleteReading(reading.id);
    setBusy(false);
    router.replace('/biblio');
  };

  const mainAction = async () => {
    if (reading.status === 'finished') {
      setBusy(true);
      const newId = await startReread(reading);
      setBusy(false);
      router.replace(`/progression/${newId}`);
    } else if (reading.status === 'reading') {
      router.push(`/progression/${reading.id}`);
    } else {
      setBusy(true);
      await setStatus(reading, 'reading');
      setBusy(false);
      router.push(`/progression/${reading.id}`);
    }
  };

  const mainLabel =
    reading.status === 'finished'
      ? 'relire ce livre ♡'
      : reading.status === 'reading'
        ? '+ mettre à jour ma lecture'
        : reading.status === 'to_start'
          ? 'commencer la lecture'
          : 'reprendre la lecture';

  const meta = [
    [edition.page_count ? `${edition.page_count} pages` : null, edition.publisher].filter(Boolean).join(' · '),
    reading.status === 'finished' && days ? `lu en ${plural(days, 'jour')}` : null,
    reading.status === 'reading' && progress.page != null ? `p. ${progress.page}` : null,
    reading.status === 'reading' && progress.page == null && progress.percent ? `${Math.round(progress.percent)} %` : null,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <Screen
      padded={false}
      top={
        <Header
          left={<IconButton icon="arrow-left" label="Retour" onPress={back} />}
          label="fiche livre"
          right={
            <IconButton
              icon={editing ? 'x' : 'edit-2'}
              label={editing ? 'Fermer' : 'Modifier'}
              onPress={() => {
                setEditing(!editing);
                setConfirmDelete(false);
              }}
            />
          }
        />
      }
      footer={<Button onPress={mainAction} loading={busy}>{mainLabel}</Button>}
    >
      <View style={styles.top}>
        <View>
          <Cover title={work.title} coverUrl={edition.cover_url} width={112} height={164} />
          {reading.is_favorite ? (
            <Sticker color={colors.pink} rotate={-6} style={styles.favorite}>
              coup de cœur ♡
            </Sticker>
          ) : null}
        </View>
        <View style={styles.topInfo}>
          <View style={styles.tags}>
            <Pill small color={status.color}>{status.label}</Pill>
            {work.genres[0] ? (
              <Pill small color={colors.blue}>
                {work.genres[0].toLowerCase()}
              </Pill>
            ) : null}
          </View>
          <Text style={styles.title}>{work.title}</Text>
          <Body style={{ fontSize: 12 }}>{work.authors.join(', ')}</Body>
          {work.series ? (
            <Body style={{ fontSize: 11 }}>
              {work.series.name}
              {work.series_position ? ` · tome ${Number(work.series_position)}` : ''}
            </Body>
          ) : null}
          {meta ? <Body style={{ fontSize: 11, lineHeight: 16, marginTop: 6 }}>{meta}</Body> : null}
        </View>
        <View style={styles.cherries}>
          <Cherries size={30} />
        </View>
      </View>

      {reading.status === 'finished' && reading.finished_on ? (
        <View style={{ marginTop: 26 }}>
          <Ticker
            items={[
              `terminé le ${shortDate(reading.finished_on)}`,
              ...(edition.page_count ? [`${edition.page_count} pages`] : []),
              ...(days ? [plural(days, 'jour')] : []),
            ]}
          />
        </View>
      ) : (
        <View style={{ height: 26 }} />
      )}

      <View style={styles.body}>
        {editing ? (
          <Card style={styles.edit}>
            <Label style={{ fontSize: 10 }}>changer le statut</Label>
            <View style={styles.wrap}>
              {(Object.keys(STATUS_LABELS) as ReadingStatus[]).map((s) => (
                <Pill
                  key={s}
                  selected={reading.status === s}
                  disabled={busy}
                  onPress={() => changeStatus(s)}
                >
                  {STATUS_LABELS[s].label}
                </Pill>
              ))}
            </View>
            {confirmDelete ? (
              <View style={styles.wrap}>
                <Body style={{ fontSize: 12 }}>retirer ce livre de ta biblio ?</Body>
                <Pill color={colors.pink} onPress={remove} disabled={busy}>
                  oui, retirer
                </Pill>
                <Pill onPress={() => setConfirmDelete(false)}>non</Pill>
              </View>
            ) : (
              <TextLink onPress={() => setConfirmDelete(true)}>retirer de ma biblio</TextLink>
            )}
          </Card>
        ) : null}

        {reading.rating != null ? (
          <Card style={styles.rating} onPress={() => router.push(`/termine/${reading.id}`)}>
            <View>
              <Label style={{ fontSize: 10, marginBottom: 6 }}>ma note</Label>
              <Stars rating={reading.rating} />
            </View>
            <Text style={styles.ratingValue}>{formatRating(reading.rating)}</Text>
          </Card>
        ) : reading.status === 'finished' ? (
          <Card style={styles.rating} onPress={() => router.push(`/termine/${reading.id}`)}>
            <Label style={{ fontSize: 10 }}>pas encore noté</Label>
            <Pill>noter ★</Pill>
          </Card>
        ) : null}

        {reading.review || reading.review_spoiler ? (
          <Card color={colors.pink} style={styles.review} onPress={() => router.push(`/avis/${reading.id}`)}>
            <Label style={{ fontSize: 10 }}>mon avis</Label>
            {reading.review ? <Text style={styles.reviewText}>« {reading.review} »</Text> : null}
            {reading.review_spoiler ? (
              <Pressable
                onPress={() => setRevealed(!revealed)}
                accessibilityRole="button"
                accessibilityLabel={revealed ? 'Cacher le spoiler' : 'Révéler le spoiler'}
                style={styles.spoiler}
              >
                {revealed ? (
                  <Body style={{ fontSize: 12, lineHeight: 17 }}>{reading.review_spoiler}</Body>
                ) : (
                  <Label style={{ fontSize: 10, textAlign: 'center' }}>spoiler · toucher pour révéler</Label>
                )}
              </Pressable>
            ) : null}
          </Card>
        ) : reading.status === 'finished' ? (
          <Card color={colors.pink} style={styles.review} onPress={() => router.push(`/avis/${reading.id}`)}>
            <Label style={{ fontSize: 10 }}>mon avis</Label>
            <Text style={[styles.reviewText, { opacity: 0.7 }]}>qu'est-ce que tu en as pensé ?</Text>
          </Card>
        ) : null}

        <Card color={colors.blue} style={styles.readings}>
          <Body style={{ fontSize: 12 }}>
            <Text style={{ fontFamily: fonts.monoBold }}>lecture n°{readingNumber}</Text>
            {reading.started_on
              ? ` · ${shortDate(reading.started_on)}${reading.finished_on ? ` → ${shortDate(reading.finished_on)}` : ''}`
              : ''}
          </Body>
          <Body style={{ fontSize: 12 }}>{plural(sessions.length, 'session')}</Body>
        </Card>
        {allReadings.length > 1 ? (
          <View style={styles.wrap}>
            {allReadings
              .filter((r) => r.id !== reading.id)
              .map((r) => (
                <Pill key={r.id} small onPress={() => router.push(`/livre/${r.id}`)}>
                  lecture n°{allReadings.findIndex((x) => x.id === r.id) + 1}
                </Pill>
              ))}
          </View>
        ) : null}

        {work.description ? (
          <Body style={{ fontSize: 12, lineHeight: 18 }} numberOfLines={8}>
            {work.description.replace(/<[^>]+>/g, '')}
          </Body>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 18, paddingTop: 4, flexDirection: 'row', gap: 16 },
  favorite: { position: 'absolute', left: -6, bottom: -12, width: 132 },
  topInfo: { flex: 1, gap: 6 },
  tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  title: { fontFamily: fonts.serif, fontSize: 31, lineHeight: 32, color: colors.ink },
  cherries: { position: 'absolute', right: 18, top: 120 },
  body: { paddingHorizontal: 18, paddingTop: space.lg, gap: 12 },
  edit: { padding: 14, gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  rating: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingValue: {
    fontFamily: fonts.display,
    fontSize: 34,
    backgroundColor: colors.pink,
    paddingHorizontal: 8,
    paddingVertical: 2,
    color: colors.ink,
  },
  review: { padding: 14, gap: 8 },
  reviewText: { fontFamily: fonts.serifItalic, fontSize: 18, lineHeight: 23, color: colors.ink },
  spoiler: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.ink,
    borderRadius: 10,
    backgroundColor: colors.card,
    padding: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  readings: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
