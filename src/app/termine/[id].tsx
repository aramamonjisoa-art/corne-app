import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Cover } from '@/components/Cover';
import { GoalRing, Ticker } from '@/components/Decor';
import { Screen } from '@/components/Screen';
import { StarInput } from '@/components/Stars';
import { Body, Button, Card, ErrorText, Header, Highlight, IconButton, Label, Loading, Sticker, TextLink } from '@/components/ui';
import { fetchFinishedIn, fetchGoal, fetchReading, setStatus, updateReading } from '@/lib/books';
import { daysBetween, formatRating, parseISODate, plural, shortDate, yearProgress } from '@/lib/format';
import type { ReadingWithBook } from '@/lib/types';
import { colors, fonts, space } from '@/theme/tokens';

type Loaded = { reading: ReadingWithBook; goal: number | null; finishedCount: number; rank: number };

/**
 * "Tu as fini !": marks the book as read, asks for a quarter-star rating,
 * shows the +1 on the yearly goal, then the review now or later.
 */
export default function FinishedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [favorite, setFavorite] = useState(false);

  useEffect(() => {
    (async () => {
      let reading = await fetchReading(id);
      if (reading.status !== 'finished') {
        await setStatus(reading, 'finished');
        reading = await fetchReading(id);
      }
      const year = parseISODate(reading.finished_on!).getFullYear();
      const [goal, finished] = await Promise.all([fetchGoal(year), fetchFinishedIn(year)]);
      const rank = finished.findIndex((r) => r.id === reading.id) + 1;
      setData({ reading, goal, finishedCount: finished.length, rank: rank || finished.length });
      setRating(reading.rating ?? 0);
      setFavorite(reading.is_favorite);
    })().catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [id]);

  const persist = (patch: { rating?: number; is_favorite?: boolean }) => {
    updateReading(id, patch).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  };

  const close = () => router.replace(`/livre/${id}`);

  if (!data) {
    return (
      <Screen top={<Header left={<IconButton icon="x" label="Fermer" onPress={() => router.replace('/')} />} label="livre terminé" />}>
        {error ? <ErrorText>oups : {error}</ErrorText> : <Loading />}
      </Screen>
    );
  }

  const { reading, goal, finishedCount, rank } = data;
  const { work, ...edition } = reading.edition;
  const year = parseISODate(reading.finished_on!).getFullYear();
  const days = reading.started_on ? daysBetween(reading.started_on, reading.finished_on!) : null;
  const left = goal ? goal - finishedCount : 0;
  const isThisYear = year === new Date().getFullYear();
  const { day, days: daysInYear } = yearProgress();

  return (
    <Screen
      padded={false}
      top={
        <>
          <Header
            left={<IconButton icon="x" label="Fermer" onPress={close} />}
            label="livre terminé"
            right={<View style={{ width: 44 }} />}
          />
          <Ticker
            items={[
              "c'est lu",
              ...(edition.page_count ? [`${edition.page_count} pages`] : []),
              ...(days ? [plural(days, 'jour')] : []),
            ]}
          />
        </>
      }
      footer={
        <>
          <Button onPress={() => router.replace(`/avis/${id}`)}>
            {reading.review ? 'modifier mon avis' : 'écrire mon avis'}
          </Button>
          <Button light onPress={close}>
            plus tard
          </Button>
        </>
      }
    >
      <View style={styles.content}>
        <View style={styles.hero}>
          <Cover title={work.title} coverUrl={edition.cover_url} width={92} height={134} />
          <View style={{ flex: 1 }}>
            <Highlight size={28}>tu as fini</Highlight>
            <Text style={styles.title} numberOfLines={3}>
              {work.title} !
            </Text>
            <Body style={{ fontSize: 11, marginTop: 8 }}>
              {reading.started_on
                ? `du ${shortDate(reading.started_on)} au ${shortDate(reading.finished_on!)}`
                : `le ${shortDate(reading.finished_on!)}`}
            </Body>
          </View>
          <Sticker color={colors.green} rotate={9} style={styles.sticker}>
            {`${rank === 1 ? '1er' : `${rank}e`} livre\nde ${year} !`}
          </Sticker>
        </View>

        <Card style={styles.ratingCard}>
          <Label style={{ fontSize: 10 }}>ta note</Label>
          <View style={styles.ratingRow}>
            <StarInput
              value={rating}
              onChange={setRating}
              onCommit={(value) => persist({ rating: value })}
            />
            <Text style={styles.ratingValue}>{rating ? formatRating(rating) : '–'}</Text>
          </View>
          <Body style={{ fontSize: 11, textAlign: 'center' }}>
            glisse sur les étoiles : chaque étoile se coupe en quarts
          </Body>
        </Card>

        {goal ? (
          <Card color={colors.green} style={styles.goal}>
            <GoalRing percent={(finishedCount / goal) * 100} />
            <View style={{ flex: 1 }}>
              <Label style={{ fontSize: 10 }}>objectif {year} · +1</Label>
              <Text style={styles.goalText}>
                {finishedCount} {finishedCount > 1 ? 'livres' : 'livre'} sur {goal}
              </Text>
              <Body style={{ fontSize: 12, marginTop: 3 }}>
                {left <= 0
                  ? 'objectif atteint ✦ bravo !'
                  : isThisYear
                    ? `plus que ${left}, tu as ${plural(daysInYear - day + 1, 'jour')} ♡`
                    : `plus que ${left}`}
              </Body>
            </View>
          </Card>
        ) : (
          <Card color={colors.green} style={styles.goal} onPress={() => router.push('/reglages')}>
            <View style={{ flex: 1 }}>
              <Label style={{ fontSize: 10 }}>{plural(finishedCount, 'livre lu', 'livres lus')} en {year}</Label>
              <Text style={styles.goalText}>fixe-toi un objectif ?</Text>
              <TextLink onPress={() => router.push('/reglages')}>choisir dans les réglages →</TextLink>
            </View>
          </Card>
        )}

        <Pressable
          style={styles.toggleRow}
          onPress={() => {
            setFavorite(!favorite);
            persist({ is_favorite: !favorite });
          }}
          accessibilityRole="switch"
          accessibilityState={{ checked: favorite }}
        >
          <Body bold style={{ fontSize: 13 }}>
            coup de cœur ♡
          </Body>
          <View style={[styles.switch, favorite && styles.switchOn]}>
            <View style={[styles.knob, favorite ? styles.knobOn : null]} />
          </View>
        </Pressable>
        {error ? <ErrorText>oups : {error}</ErrorText> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 20, gap: space.lg },
  hero: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  title: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 36, color: colors.ink, marginTop: 6 },
  sticker: { position: 'absolute', right: -2, top: -12 },
  ratingCard: { padding: space.lg, gap: 12, alignItems: 'center' },
  ratingRow: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  ratingValue: {
    fontFamily: fonts.display,
    fontSize: 30,
    backgroundColor: colors.pink,
    paddingHorizontal: 8,
    paddingVertical: 1,
    color: colors.ink,
  },
  goal: { paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', gap: 16, alignItems: 'center' },
  goalText: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 25, color: colors.ink, marginTop: 2 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  switch: {
    width: 46,
    height: 28,
    borderRadius: 99,
    borderWidth: 1.5,
    borderColor: colors.ink,
    backgroundColor: colors.card,
    justifyContent: 'center',
  },
  switchOn: { backgroundColor: colors.ink },
  knob: { width: 20, height: 20, borderRadius: 99, backgroundColor: colors.ink, marginLeft: 3 },
  knobOn: { backgroundColor: colors.pink, marginLeft: 21 },
});
