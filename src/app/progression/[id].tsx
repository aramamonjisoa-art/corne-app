import { router, useLocalSearchParams } from 'expo-router';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';

import { Cover } from '@/components/Cover';
import { GridPaper } from '@/components/GridPaper';
import { Body, Button, Card, ErrorText, IconButton, inputStyle, Label, Loading, Pill, TextLink } from '@/components/ui';
import { addSession, fetchReading, fetchSessions, progressOf, setStatus } from '@/lib/books';
import { formatStopwatch } from '@/lib/format';
import { useReadingTimer } from '@/lib/timer';
import { useData } from '@/lib/useData';
import { colors, fonts, space } from '@/theme/tokens';

async function load(id: string) {
  const [reading, sessions] = await Promise.all([fetchReading(id), fetchSessions([id])]);
  return { reading, sessions };
}

/** Draggable progress bar. */
function Slider({ value, max, onChange }: { value: number; max: number; onChange: (v: number) => void }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const box = useRef({ x: 0, width: 1 });
  const percent = max ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;

  const at = (e: GestureResponderEvent) => {
    const ratio = (e.nativeEvent.pageX - box.current.x) / box.current.width;
    onChange(Math.round(Math.max(0, Math.min(1, ratio)) * max));
  };

  return (
    <View
      ref={ref}
      style={styles.sliderHit}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        const pageX = e.nativeEvent.pageX;
        ref.current?.measureInWindow((x, _y, width) => {
          box.current = { x, width: width || 1 };
          onChange(Math.round(Math.max(0, Math.min(1, (pageX - x) / (width || 1))) * max));
        });
      }}
      onResponderMove={at}
      accessibilityRole="adjustable"
      accessibilityValue={{ min: 0, max, now: value }}
    >
      <View style={styles.sliderTrack} pointerEvents="none">
        <View style={[styles.sliderFill, { width: `${percent}%` }]} />
        <View style={[styles.sliderThumb, { left: `${percent}%` }]} />
      </View>
    </View>
  );
}

/** Progress update: page or %, stopwatch, then save as a reading session. */
export default function ProgressScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error } = useData(() => load(id), [id]);
  const timer = useReadingTimer(id);

  const [mode, setMode] = useState<'pages' | 'percent'>('pages');
  const [value, setValue] = useState(0);
  const [initialised, setInitialised] = useState(false);
  const [manualTime, setManualTime] = useState<string | null>(null);
  const [day, setDay] = useState<'today' | 'yesterday'>('today');
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const pageCount = data?.reading.edition.page_count ?? null;
  const before = data ? progressOf(pageCount, data.sessions) : { page: null, percent: 0 };
  const beforeValue = mode === 'pages' ? (before.page ?? 0) : Math.round(before.percent);
  const max = mode === 'pages' ? (pageCount ?? 0) : 100;

  // Start from where you left off; books without a page count use %.
  useEffect(() => {
    if (!data || initialised) return;
    const usePages = !!pageCount && (before.page != null || data.sessions.length === 0);
    setMode(usePages ? 'pages' : 'percent');
    setValue(usePages ? (before.page ?? 0) : Math.round(before.percent));
    setInitialised(true);
  }, [data, initialised, pageCount, before.page, before.percent]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!data) {
    return (
      <View style={styles.root}>
        <SafeAreaView>{error ? <ErrorText>{error}</ErrorText> : <Loading />}</SafeAreaView>
      </View>
    );
  }

  const { reading } = data;
  const { work, ...edition } = reading.edition;
  const delta = value - beforeValue;

  const switchMode = (next: 'pages' | 'percent') => {
    if (next === mode || (next === 'pages' && !pageCount)) return;
    // Convert the current value so the slider stays at the same place.
    if (pageCount) setValue(next === 'pages' ? Math.round((value / 100) * pageCount) : Math.round((value / pageCount) * 100));
    setMode(next);
  };

  const minutes = () => {
    if (manualTime != null) {
      const typed = parseInt(manualTime, 10);
      return Number.isNaN(typed) ? null : typed;
    }
    return timer.elapsed >= 30_000 ? Math.max(1, Math.round(timer.elapsed / 60_000)) : null;
  };

  /** Saves the session; returns true when the book is now complete. */
  const saveSession = async (): Promise<boolean> => {
    const duration = minutes();
    const changed = value !== beforeValue;
    if (changed || duration) {
      const occurredAt = new Date();
      if (day === 'yesterday') occurredAt.setDate(occurredAt.getDate() - 1);
      const page = mode === 'pages' ? value : pageCount ? Math.round((value / 100) * pageCount) : null;
      await addSession({
        readingId: reading.id,
        occurredAt,
        pageReached: mode === 'pages' ? value : null,
        percentReached: mode === 'percent' ? value : null,
        pagesRead: page != null && before.page != null ? Math.max(0, page - before.page) : mode === 'pages' ? Math.max(0, value) : null,
        durationMinutes: duration,
      });
    }
    if (reading.status !== 'reading') await setStatus(reading, 'reading');
    timer.reset();
    return mode === 'pages' ? !!pageCount && value >= pageCount : value >= 100;
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setSaveError(null);
    try {
      await action();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const onSave = () =>
    run(async () => {
      const complete = await saveSession();
      if (complete) router.replace(`/termine/${reading.id}`);
      else close();
    });

  const onFinish = () =>
    run(async () => {
      await saveSession();
      router.replace(`/termine/${reading.id}`);
    });

  const onAbandon = () =>
    run(async () => {
      await setStatus(reading, 'abandoned');
      timer.reset();
      router.replace(`/livre/${reading.id}`);
    });

  const detail = [work.authors.join(', '), work.series_position ? `tome ${Number(work.series_position)}` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.dimmed}>
        <Cover title={work.title} coverUrl={edition.cover_url} width={44} height={64} flat />
        <Text style={styles.dimmedTitle} numberOfLines={1}>
          {work.title}
        </Text>
      </SafeAreaView>

      <View style={styles.sheet}>
        <GridPaper />
        <ScrollView contentContainerStyle={styles.sheetInner} keyboardShouldPersistTaps="handled">
          <View style={styles.handle} />
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Label style={{ fontSize: 10 }}>mettre à jour</Label>
              <Text style={styles.title} numberOfLines={2}>
                {work.title}
              </Text>
              <Body style={{ fontSize: 11 }}>{detail}</Body>
            </View>
            <IconButton icon="x" label="Fermer" onPress={close} />
          </View>

          <View style={styles.row}>
            <Pill selected={mode === 'pages'} onPress={() => switchMode('pages')} style={styles.grow} disabled={!pageCount}>
              en pages
            </Pill>
            <Pill selected={mode === 'percent'} onPress={() => switchMode('percent')} style={styles.grow}>
              en %
            </Pill>
          </View>

          <Card color={colors.pink} style={styles.counter}>
            <Label style={{ fontSize: 10 }}>{mode === 'pages' ? 'je suis à la page' : "j'en suis à"}</Label>
            <View style={styles.numberRow}>
              <TextInput
                value={String(value)}
                onChangeText={(t) => {
                  const n = parseInt(t.replace(/\D/g, ''), 10);
                  setValue(Number.isNaN(n) ? 0 : max ? Math.min(n, max) : n);
                }}
                keyboardType="number-pad"
                selectTextOnFocus
                style={styles.bigNumber}
                accessibilityLabel={mode === 'pages' ? 'page actuelle' : 'pourcentage lu'}
              />
              <Text style={styles.max}>{mode === 'pages' ? `/ ${pageCount}` : '%'}</Text>
            </View>
            <Slider value={value} max={max} onChange={setValue} />
            <View style={styles.beforeRow}>
              <Body style={{ fontSize: 11 }}>
                avant : {mode === 'pages' ? `p. ${beforeValue}` : `${beforeValue} %`}
              </Body>
              {delta > 0 ? (
                <Body bold style={{ fontSize: 11 }}>
                  +{delta} {mode === 'pages' ? 'pages' : '%'} {day === 'today' ? "aujourd'hui" : 'hier'}
                </Body>
              ) : null}
            </View>
          </Card>

          <View style={styles.row}>
            {(mode === 'pages' ? [10, 25, 50] : [5, 10, 25]).map((step) => (
              <Pill key={step} style={styles.grow} onPress={() => setValue(Math.min(max || Infinity, value + step))}>
                +{step} {mode === 'pages' ? 'p.' : '%'}
              </Pill>
            ))}
          </View>

          <View style={[styles.row, { alignItems: 'flex-end' }]}>
            <Card color={colors.blue} style={styles.timer}>
              {manualTime == null ? (
                <>
                  <Pressable
                    onPress={timer.toggle}
                    accessibilityRole="button"
                    accessibilityLabel={timer.running ? 'Mettre le chrono en pause' : 'Lancer le chrono'}
                    style={styles.play}
                  >
                    <Feather name={timer.running ? 'pause' : 'play'} size={18} color={colors.onInk} />
                  </Pressable>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Label style={{ fontSize: 9 }}>chrono</Label>
                    <Text style={styles.time}>{formatStopwatch(timer.elapsed)}</Text>
                  </View>
                  <TextLink onPress={() => setManualTime('')} style={styles.manualLink}>
                    {'saisir\nà la main'}
                  </TextLink>
                </>
              ) : (
                <>
                  <TextInput
                    value={manualTime}
                    onChangeText={(t) => setManualTime(t.replace(/\D/g, ''))}
                    placeholder="30"
                    placeholderTextColor={colors.inkSoft}
                    keyboardType="number-pad"
                    autoFocus
                    style={[inputStyle, { flex: 1, paddingVertical: 8 }]}
                    accessibilityLabel="durée en minutes"
                  />
                  <Body bold>min</Body>
                  <TextLink onPress={() => setManualTime(null)} style={styles.manualLink}>
                    chrono
                  </TextLink>
                </>
              )}
            </Card>
            <View style={{ flex: 1, gap: 5 }}>
              <Label style={{ fontSize: 10 }}>quand</Label>
              <Pill onPress={() => setDay(day === 'today' ? 'yesterday' : 'today')} style={{ minHeight: 42 }}>
                {day === 'today' ? "aujourd'hui ▾" : 'hier ▾'}
              </Pill>
            </View>
          </View>

          {saveError ? <ErrorText>oups : {saveError}</ErrorText> : null}
          <Button onPress={onSave} loading={busy}>
            enregistrer la session
          </Button>

          <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'center' }]}>
            <Pill color={colors.green} onPress={onFinish} disabled={busy}>
              j'ai fini ce livre ♡
            </Pill>
            {confirmAbandon ? (
              <View style={[styles.row, { alignItems: 'center' }]}>
                <TextLink onPress={onAbandon}>oui, abandonner</TextLink>
                <TextLink onPress={() => setConfirmAbandon(false)}>non</TextLink>
              </View>
            ) : (
              <TextLink onPress={() => setConfirmAbandon(true)}>abandonner…</TextLink>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#8D8A84' },
  dimmed: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    opacity: 0.7,
  },
  dimmedTitle: { fontFamily: fonts.serif, fontSize: 26, color: colors.onInk, flex: 1 },
  sheet: {
    flex: 1,
    backgroundColor: colors.paper,
    borderTopWidth: 1.5,
    borderColor: colors.ink,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  sheetInner: { paddingTop: 12, paddingHorizontal: 20, paddingBottom: space.xxl, gap: 14 },
  handle: { width: 44, height: 5, borderRadius: 9, backgroundColor: colors.ink, alignSelf: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 28, color: colors.ink },
  row: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1, minHeight: 40 },
  counter: { padding: space.lg, alignItems: 'stretch' },
  numberRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 },
  bigNumber: {
    fontFamily: fonts.display,
    fontSize: 56,
    color: colors.ink,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 2,
    width: 150,
    textAlign: 'center',
  },
  max: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  sliderHit: { paddingVertical: 14, marginTop: 4 },
  sliderTrack: {
    height: 12,
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 99,
    backgroundColor: colors.card,
  },
  sliderFill: { height: '100%', backgroundColor: colors.ink, borderRadius: 99 },
  sliderThumb: {
    position: 'absolute',
    top: -7,
    width: 24,
    height: 24,
    marginLeft: -12,
    borderRadius: 99,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  beforeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  timer: { flex: 1.6, padding: 6, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  play: {
    width: 44,
    height: 44,
    borderRadius: 99,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  manualLink: { fontSize: 10, textAlign: 'right' },
});
