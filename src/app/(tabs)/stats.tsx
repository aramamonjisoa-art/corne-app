import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GoalRing } from '@/components/Decor';
import { Screen } from '@/components/Screen';
import { Body, Card, Empty, ErrorText, Label, Loading, Pill, TextLink } from '@/components/ui';
import { fetchActiveYears, fetchFinishedIn, fetchGoal, fetchSessionsSince } from '@/lib/books';
import { formatNumber, formatRating, MONTH_INITIALS, parseISODate, plural, yearProgress } from '@/lib/format';
import { useData } from '@/lib/useData';
import { colors, fonts, space } from '@/theme/tokens';

async function loadStats(year: number) {
  const [years, finished, previous, goal, sessions] = await Promise.all([
    fetchActiveYears(),
    fetchFinishedIn(year),
    fetchFinishedIn(year - 1),
    fetchGoal(year),
    fetchSessionsSince(`${year}-01-01`, `${year + 1}-01-01`),
  ]);
  return { years, finished, previousCount: previous.length, goal, sessions };
}

/** Basic stats for a year and the yearly goal. */
export default function StatsScreen() {
  const [year, setYear] = useState(new Date().getFullYear());
  const { data, error, loading } = useData(() => loadStats(year), [year]);

  const nextYear = () => {
    if (!data || data.years.length < 2) return;
    const i = data.years.indexOf(year);
    setYear(data.years[(i + 1) % data.years.length]);
  };

  const header = (
    <View style={styles.header}>
      <Text style={styles.h1}>mes stats</Text>
      <Pill onPress={nextYear} style={{ minHeight: 40 }} accessibilityLabel="Changer d'année">
        {year} {data && data.years.length > 1 ? '▾' : ''}
      </Pill>
    </View>
  );

  if (!data) {
    return (
      <Screen withTabBar top={header}>
        {loading ? <Loading /> : null}
        {error ? <ErrorText>oups, impossible de charger : {error}</ErrorText> : null}
      </Screen>
    );
  }

  const { finished, previousCount, goal, sessions } = data;
  const count = finished.length;
  const pages = finished.reduce((sum, r) => sum + (r.edition.page_count ?? 0), 0);
  const isCurrent = year === new Date().getFullYear();
  const elapsedDays = isCurrent ? yearProgress().day : yearProgress(new Date(year, 11, 31)).days;
  const rated = finished.filter((r) => r.rating != null);
  const average = rated.length ? rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length : null;
  const minutes = sessions.reduce((s, x) => s + (x.duration_minutes ?? 0), 0);
  const timedSessions = sessions.filter((s) => s.duration_minutes).length;
  const diff = count - previousCount;

  const months = Array.from({ length: 12 }, (_, m) =>
    finished.filter((r) => r.finished_on && parseISODate(r.finished_on).getMonth() === m).length,
  );
  const record = Math.max(...months);
  const thisMonth = isCurrent ? new Date().getMonth() : -1;

  const formats = { paper: 0, ebook: 0, audio: 0 };
  finished.forEach((r) => (formats[r.edition.format] += 1));
  const best = [...rated].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];

  if (count === 0 && sessions.length === 0) {
    return (
      <Screen withTabBar top={header}>
        <Empty text="tes stats se rempliront dès ta première session." />
        <GoalCard year={year} count={0} goal={goal} />
      </Screen>
    );
  }

  return (
    <Screen withTabBar top={header}>
      <View style={styles.tiles}>
        <Tile
          color={colors.pink}
          label="livres lus"
          value={String(count)}
          hint={`${diff >= 0 ? '+' : ''}${diff} vs ${year - 1}`}
        />
        <Tile
          color={colors.blue}
          label="pages"
          value={formatNumber(pages)}
          hint={`≈ ${Math.round(pages / Math.max(1, elapsedDays))} par jour`}
        />
        <Tile
          label="note moyenne"
          value={average != null ? String(Math.round((average / 4) * 10) / 10).replace('.', ',') : '–'}
          hint={plural(rated.length, 'note')}
        />
        <Tile
          label="temps de lecture"
          value={minutes >= 60 ? `${Math.round(minutes / 60)} h` : `${minutes} min`}
          hint={`sur ${plural(timedSessions, 'session')}`}
        />
      </View>

      <GoalCard year={year} count={count} goal={goal} />

      <Card style={styles.chartCard}>
        <View style={styles.between}>
          <Label style={{ fontSize: 10 }}>livres par mois</Label>
          <Body style={{ fontSize: 10 }}>record : {record}</Body>
        </View>
        <View style={styles.bars}>
          {months.map((n, m) => (
            <View key={m} style={styles.barCol} accessibilityLabel={`${n} en ${MONTH_INITIALS[m]}`}>
              <Text style={styles.barValue}>{n || ''}</Text>
              <View
                style={[
                  styles.bar,
                  {
                    height: record ? Math.max(n ? 6 : 2, (n / record) * 84) : 2,
                    backgroundColor: m === thisMonth ? colors.cherry : colors.ink,
                  },
                ]}
              />
              <Text style={styles.barLabel}>{MONTH_INITIALS[m]}</Text>
            </View>
          ))}
        </View>
      </Card>

      {count ? (
        <Card style={styles.formatCard}>
          <View style={styles.between}>
            <Label style={{ fontSize: 10 }}>formats</Label>
            <Body style={{ fontSize: 11 }}>
              {[
                `papier ${formats.paper}`,
                `ebook ${formats.ebook}`,
                formats.audio ? `audio ${formats.audio}` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Body>
          </View>
          <View style={styles.split}>
            <View style={{ flex: formats.paper, backgroundColor: colors.ink }} />
            <View style={{ flex: formats.ebook, backgroundColor: colors.blue }} />
            <View style={{ flex: formats.audio, backgroundColor: colors.green }} />
          </View>
          {best ? (
            <Body style={{ fontSize: 11 }}>
              mieux noté : <Text style={{ fontFamily: fonts.monoBold }}>{best.edition.work.title}</Text> ·{' '}
              {formatRating(best.rating!)} ★
            </Body>
          ) : null}
        </Card>
      ) : null}
    </Screen>
  );
}

function Tile({ label, value, hint, color = colors.card }: { label: string; value: string; hint: string; color?: string }) {
  return (
    <Card color={color} style={styles.tile}>
      <Label style={{ fontSize: 10 }}>{label}</Label>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Body style={{ fontSize: 11, marginTop: 2 }}>{hint}</Body>
    </Card>
  );
}

function GoalCard({ year, count, goal }: { year: number; count: number; goal: number | null }) {
  return (
    <Card color={colors.green} style={styles.goal}>
      {goal ? <GoalRing percent={(count / goal) * 100} size={56} /> : null}
      <View style={{ flex: 1 }}>
        <Label style={{ fontSize: 10 }}>objectif {year}</Label>
        <Text style={styles.goalText}>
          {goal ? `${count} ${count > 1 ? 'livres' : 'livre'} sur ${goal}` : 'pas encore d’objectif'}
        </Text>
        <TextLink onPress={() => router.push('/reglages')} style={{ fontSize: 11 }}>
          {goal ? "modifier l'objectif" : 'fixer un objectif'}
        </TextLink>
      </View>
    </Card>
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
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexBasis: '47%', flexGrow: 1, paddingVertical: 12, paddingHorizontal: 14 },
  tileValue: { fontFamily: fonts.display, fontSize: 30, letterSpacing: -0.6, color: colors.ink, marginTop: 4 },
  goal: { paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', gap: 14, alignItems: 'center' },
  goalText: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 23, color: colors.ink },
  chartCard: { paddingVertical: 12, paddingHorizontal: 14 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bars: { flexDirection: 'row', gap: 5, alignItems: 'flex-end', marginTop: space.sm },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barValue: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.ink },
  bar: { width: '100%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  barLabel: { fontFamily: fonts.mono, fontSize: 10, color: colors.ink },
  formatCard: { paddingVertical: 12, paddingHorizontal: 14, gap: 8 },
  split: {
    flexDirection: 'row',
    height: 14,
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 99,
    overflow: 'hidden',
  },
});
