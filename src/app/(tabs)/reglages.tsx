import { router } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Logo } from '@/components/Decor';
import { Screen } from '@/components/Screen';
import { Body, Card, ErrorText, Label, Pill } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { exportAll, exportCsv, fetchGoal, saveGoal } from '@/lib/books';
import { saveTextFile } from '@/lib/download';
import { plural, toISODate } from '@/lib/format';
import { fillCovers } from '@/lib/goodreads';
import { supabase } from '@/lib/supabase';
import { flushQueue, useSyncState } from '@/lib/offline';
import { useData } from '@/lib/useData';
import { colors, fonts } from '@/theme/tokens';

function Row({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/** Settings: yearly goal, export, account. */
export default function SettingsScreen() {
  const { session } = useAuth();
  const sync = useSyncState();
  const year = new Date().getFullYear();
  const { data: savedGoal } = useData(() => fetchGoal(year), [year]);
  const [goal, setGoal] = useState<number | null>(null);
  const [exporting, setExporting] = useState<'csv' | 'json' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [covers, setCovers] = useState<
    { state: 'idle' } | { state: 'running'; done: number; total: number } | { state: 'done'; found: number }
  >({ state: 'idle' });
  const stopCovers = useRef(false);

  // Stop the cover search when leaving the screen.
  useEffect(() => () => {
    stopCovers.current = true;
  }, []);

  const findCovers = async () => {
    setError(null);
    stopCovers.current = false;
    setCovers({ state: 'running', done: 0, total: 0 });
    try {
      const found = await fillCovers(
        (done, total) => setCovers({ state: 'running', done, total }),
        () => stopCovers.current,
      );
      setCovers({ state: 'done', found });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setCovers({ state: 'idle' });
    }
  };

  useEffect(() => {
    if (savedGoal !== undefined) setGoal(savedGoal);
  }, [savedGoal]);

  // Save the goal shortly after the last tap on - / +.
  useEffect(() => {
    if (goal == null || goal === savedGoal) return;
    const timer = setTimeout(() => {
      saveGoal(year, goal)
        .then(() => setSaved(true))
        .catch((e) => setError(e instanceof Error ? e.message : String(e)));
    }, 600);
    setSaved(false);
    return () => clearTimeout(timer);
  }, [goal, savedGoal, year]);

  const doExport = async (kind: 'csv' | 'json') => {
    setExporting(kind);
    setError(null);
    try {
      const date = toISODate();
      if (kind === 'csv') await saveTextFile(`corne-${date}.csv`, await exportCsv(), 'text/csv');
      else
        await saveTextFile(
          `corne-${date}.json`,
          JSON.stringify(await exportAll(), null, 2),
          'application/json',
        );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setExporting(null);
    }
  };

  const current = goal ?? 0;

  return (
    <Screen
      withTabBar
      top={
        <View style={styles.header}>
          <Text style={styles.h1}>réglages</Text>
          <Logo size={22} />
        </View>
      }
    >
      <Card color={colors.green} style={styles.card}>
        <Label style={{ fontSize: 10 }}>lecture</Label>
        <Row
          title={`objectif ${year}`}
          hint={goal ? `${goal} livres dans l'année${saved ? ' · enregistré ✓' : ''}` : 'pas encore fixé'}
        >
          <View style={styles.stepper}>
            <Pill
              onPress={() => setGoal(Math.max(1, current - 1))}
              disabled={current <= 1}
              accessibilityLabel="Un livre de moins"
              style={styles.stepButton}
            >
              −
            </Pill>
            <Text style={styles.goalValue}>{goal ?? '–'}</Text>
            <Pill
              onPress={() => setGoal(current ? current + 1 : 12)}
              accessibilityLabel="Un livre de plus"
              style={styles.stepButton}
            >
              +
            </Pill>
          </View>
        </Row>
      </Card>

      <Card style={styles.card}>
        <Label style={{ fontSize: 10 }}>mes données</Label>
        <Row title="exporter ma biblio" hint="une copie complète, à garder où tu veux">
          <View style={styles.pills}>
            <Pill small onPress={() => doExport('csv')} disabled={!!exporting}>
              {exporting === 'csv' ? '…' : 'CSV'}
            </Pill>
            <Pill small onPress={() => doExport('json')} disabled={!!exporting}>
              {exporting === 'json' ? '…' : 'JSON'}
            </Pill>
          </View>
        </Row>
        <Row
          title="synchronisation"
          hint={
            !sync.online
              ? `hors-ligne · ${sync.pending ? `${sync.pending} en attente, envoyé dès le retour du réseau` : 'tout est gardé sur le téléphone'}`
              : sync.syncing
                ? 'envoi en cours…'
                : sync.pending
                  ? `${sync.pending} en attente`
                  : 'tout est synchronisé · hors-ligne ok'
          }
        >
          <Pill small onPress={() => flushQueue()} disabled={sync.syncing}>
            sync
          </Pill>
        </Row>
        <Row title="importer depuis Goodreads" hint="fichier CSV · statuts, notes, avis et séries repris">
          <Pill small onPress={() => router.push('/import')}>
            importer
          </Pill>
        </Row>
        <Row
          title="couvertures manquantes"
          hint={
            covers.state === 'running'
              ? covers.total
                ? `recherche… ${covers.done}/${covers.total}`
                : 'recherche…'
              : covers.state === 'done'
                ? covers.found
                  ? `${plural(covers.found, 'couverture trouvée', 'couvertures trouvées')} ✓`
                  : 'rien de nouveau trouvé'
                : 'les cherche par ISBN pour les livres sans couverture'
          }
        >
          {covers.state === 'running' ? (
            <Pill small onPress={() => (stopCovers.current = true)}>
              stop
            </Pill>
          ) : (
            <Pill small onPress={findCovers} disabled={!sync.online}>
              chercher
            </Pill>
          )}
        </Row>
      </Card>

      <Card color={colors.blue} style={styles.card}>
        <Label style={{ fontSize: 10 }}>compte</Label>
        <Row title="e-mail" hint={session?.user.email ?? ''} />
        <Row title="mot de passe" hint="choisis-en un nouveau quand tu veux">
          <Pill small onPress={() => router.push('/mot-de-passe')}>
            changer
          </Pill>
        </Row>
        <Row title="se déconnecter" hint="tes données restent dans le cloud">
          <Pill small onPress={() => supabase.auth.signOut()}>
            sortir
          </Pill>
        </Row>
      </Card>

      {error ? <ErrorText>oups : {error}</ErrorText> : null}
      <Body style={{ fontSize: 11 }}>corne. v1.0 · fait avec ♡</Body>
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
  card: { paddingTop: 12, paddingHorizontal: 14, paddingBottom: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#C9BFAE',
    marginTop: 8,
  },
  rowTitle: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.ink },
  rowHint: { fontFamily: fonts.mono, fontSize: 11, color: colors.inkSoft, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepButton: { width: 44, minHeight: 40, paddingHorizontal: 0 },
  goalValue: { fontFamily: fonts.display, fontSize: 22, color: colors.ink, minWidth: 34, textAlign: 'center' },
  pills: { flexDirection: 'row', gap: 6 },
});
