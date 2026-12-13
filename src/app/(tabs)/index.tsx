import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Cover } from '@/components/Cover';
import { Cherries, GoalRing, Logo, Ticker } from '@/components/Decor';
import { Screen } from '@/components/Screen';
import {
  Body,
  Card,
  Empty,
  ErrorText,
  Highlight,
  Label,
  Loading,
  Pill,
  ProgressBar,
  Sticker,
  TextLink,
} from '@/components/ui';
import {
  fetchFinishedIn,
  fetchGoal,
  fetchLastSession,
  fetchReadings,
  fetchSessions,
  progressOf,
} from '@/lib/books';
import { formatMinutes, greetingFor, plural, relativeDay, toISODate, yearProgress } from '@/lib/format';
import { useSyncState } from '@/lib/offline';
import { useData } from '@/lib/useData';
import { colors, fonts, space } from '@/theme/tokens';

const CARD_COLORS = [colors.pink, colors.blue, colors.green];

async function loadHome() {
  const year = new Date().getFullYear();
  const [reading, goal, finished, lastSession] = await Promise.all([
    fetchReadings(['reading']),
    fetchGoal(year),
    fetchFinishedIn(year),
    fetchLastSession(),
  ]);
  const sessions = await fetchSessions(reading.map((r) => r.id));
  return { year, reading, sessions, goal, finished, lastSession };
}

/** Goal pace: "1 livre d'avance ♡", "pile dans les temps", "2 livres de retard". */
function pace(done: number, goal: number): string {
  const { day, days } = yearProgress();
  const expected = Math.floor((goal * day) / days);
  const diff = done - expected;
  if (done >= goal) return 'objectif atteint ✦ bravo';
  if (diff > 0) return `${plural(diff, 'livre')} d'avance ♡`;
  if (diff === 0) return 'pile dans les temps';
  return `${plural(-diff, 'livre')} de retard, ça se rattrape`;
}

export default function HomeScreen() {
  const { data, error, loading } = useData(loadHome);
  const sync = useSyncState();

  const greeting = greetingFor();
  const yesterday = toISODate(new Date(Date.now() - 86_400_000));
  const finishedYesterday = data?.finished.find((r) => r.finished_on === yesterday);
  const nothingInProgress = data && data.reading.length === 0;

  let hello = greeting.hello;
  let prompt = greeting.prompt;
  if (finishedYesterday) {
    hello = 'bravo';
    prompt = `${finishedYesterday.edition.work.title} est fini, on enchaîne ?`;
  } else if (nothingInProgress) {
    hello = 'bonjour';
    prompt = 'on lit quoi maintenant ?';
  }

  // Band message: today's pages after a session, else the goal, else the motto.
  const todayPages =
    data?.lastSession && toISODate(new Date(data.lastSession.occurred_at)) === toISODate()
      ? data.sessions
          .filter((s) => toISODate(new Date(s.occurred_at)) === toISODate())
          .reduce((sum, s) => sum + (s.pages_read ?? 0), 0)
      : 0;
  let band = ['un peu chaque jour', 'une page à la fois'];
  if (!sync.online) band = ['hors-ligne', 'tout est gardé, ça se synchronisera'];
  else if (todayPages > 0) band = [`+${todayPages} pages aujourd'hui`, 'bien joué'];
  else if (data?.goal) {
    const left = data.goal - data.finished.length;
    band = [
      `${plural(data.finished.length, 'livre')} en ${data.year}`,
      left > 0 ? `plus que ${left}` : 'objectif atteint',
    ];
  }

  return (
    <Screen
      withTabBar
      padded={false}
      top={
        <>
          <View style={styles.topBar}>
            <Logo />
            <Pill small color={!sync.online ? colors.pink : sync.pending ? colors.blue : colors.card}>
              {!sync.online
                ? 'HORS-LIGNE'
                : sync.pending
                  ? `SYNCHRO · ${sync.pending}`
                  : 'HORS-LIGNE OK'}
            </Pill>
          </View>
          <Ticker items={band} />
        </>
      }
    >
      <View style={styles.content}>
        <View style={styles.greeting}>
          <Highlight size={hello.length > 10 ? 34 : 46}>{hello}</Highlight>
          <Text style={styles.prompt}>{prompt}</Text>
          {data ? (
            <Sticker style={styles.yearSticker}>
              {`${plural(data.finished.length, 'livre lu', 'livres lus')}\nen ${data.year}`}
            </Sticker>
          ) : null}
          {hello.length <= 8 ? (
            <View style={styles.cherries}>
              <Cherries />
            </View>
          ) : null}
        </View>

        {loading && !data ? <Loading /> : null}
        {error ? <ErrorText>oups, impossible de charger : {error}</ErrorText> : null}

        {data ? (
          <>
            <View style={styles.sectionTitle}>
              <Text style={styles.h2}>en cours</Text>
              <TextLink onPress={() => router.push('/biblio')} style={styles.seeAll}>
                TOUT VOIR →
              </TextLink>
            </View>

            {data.reading.length === 0 ? (
              <Empty
                text="rien sur la table de chevet."
                action="choisir dans ma pile"
                onAction={() => router.push('/biblio')}
              />
            ) : (
              data.reading.map((r, i) => {
                const { work, ...edition } = r.edition;
                const sessions = data.sessions.filter((s) => s.reading_id === r.id);
                const progress = progressOf(edition.page_count, sessions);
                const detail = [
                  work.authors.join(', '),
                  work.series_position ? `tome ${Number(work.series_position)}` : null,
                  edition.format === 'ebook' ? 'ebook' : null,
                ]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <Card
                    key={r.id}
                    color={CARD_COLORS[i % CARD_COLORS.length]}
                    style={styles.bookCard}
                    onPress={() => router.push(`/livre/${r.id}`)}
                  >
                    <Cover title={work.title} coverUrl={edition.cover_url} width={64} height={92} />
                    <View style={styles.bookInfo}>
                      <Text style={styles.bookTitle} numberOfLines={2}>
                        {work.title}
                      </Text>
                      <Body style={{ fontSize: 11 }} numberOfLines={1}>
                        {detail}
                      </Body>
                      <ProgressBar percent={progress.percent} />
                      <View style={styles.bookFooter}>
                        <Body bold style={{ fontSize: 12 }}>
                          {progress.page != null && edition.page_count
                            ? `p. ${progress.page} / ${edition.page_count}`
                            : `${Math.round(progress.percent)} %`}
                        </Body>
                        <Pill onPress={() => router.push(`/progression/${r.id}`)}>+ mettre à jour</Pill>
                      </View>
                    </View>
                  </Card>
                );
              })
            )}

            {data.goal ? (
              <Card color={colors.green} style={styles.goal} onPress={() => router.push('/stats')}>
                <GoalRing percent={(data.finished.length / data.goal) * 100} />
                <View style={{ flex: 1 }}>
                  <Label style={{ fontSize: 10 }}>objectif {data.year}</Label>
                  <Text style={styles.goalText}>
                    {data.finished.length} {data.finished.length > 1 ? 'livres' : 'livre'} sur {data.goal}
                  </Text>
                  <Body style={{ fontSize: 12, marginTop: 3 }}>{pace(data.finished.length, data.goal)}</Body>
                </View>
              </Card>
            ) : (
              <Card color={colors.green} style={styles.goal} onPress={() => router.push('/reglages')}>
                <View style={{ flex: 1 }}>
                  <Label style={{ fontSize: 10 }}>objectif {data.year}</Label>
                  <Text style={styles.goalText}>combien de livres cette année ?</Text>
                  <Body style={{ fontSize: 12, marginTop: 3 }}>fixe-toi un objectif →</Body>
                </View>
              </Card>
            )}

            {data.lastSession ? (
              <Card dashed style={styles.lastSession}>
                <Body style={{ fontSize: 12 }}>
                  <Text style={{ fontFamily: fonts.monoBold }}>dernière session</Text> ·{' '}
                  {relativeDay(data.lastSession.occurred_at)}
                </Body>
                <Body style={{ fontSize: 12 }}>
                  {[
                    data.lastSession.pages_read ? `${data.lastSession.pages_read} p.` : null,
                    data.lastSession.duration_minutes ? formatMinutes(data.lastSession.duration_minutes) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Body>
              </Card>
            ) : null}
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  content: { paddingHorizontal: 20, paddingTop: 20, gap: 14 },
  greeting: { position: 'relative', paddingRight: 90 },
  prompt: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 29, color: colors.ink, marginTop: 6 },
  yearSticker: { position: 'absolute', right: 0, top: -6 },
  cherries: { position: 'absolute', right: 92, top: 22 },
  sectionTitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: space.xs,
  },
  h2: { fontFamily: fonts.display, fontSize: 19, color: colors.ink },
  seeAll: { fontSize: 10, letterSpacing: 1.2 },
  bookCard: { padding: 12, flexDirection: 'row', gap: 14 },
  bookInfo: { flex: 1, minWidth: 0, gap: 6 },
  bookTitle: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 23, color: colors.ink },
  bookFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  goal: { paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', gap: 16, alignItems: 'center' },
  goalText: { fontFamily: fonts.serif, fontSize: 23, lineHeight: 26, color: colors.ink, marginTop: 2 },
  lastSession: { paddingVertical: 9, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between' },
});
