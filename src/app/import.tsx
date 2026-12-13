import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Cover } from '@/components/Cover';
import { Screen } from '@/components/Screen';
import { Body, Button, Card, ErrorText, Header, Highlight, IconButton, Label, ProgressBar, Sticker, TextLink } from '@/components/ui';
import { fillCovers, findDuplicates, GoodreadsBook, importBooks, parseGoodreadsCsv } from '@/lib/goodreads';
import { plural } from '@/lib/format';
import { colors, fonts, space } from '@/theme/tokens';

type Step =
  | { step: 'pick' }
  | { step: 'preview'; fresh: GoodreadsBook[]; duplicates: GoodreadsBook[] }
  | { step: 'importing'; done: number; total: number }
  | { step: 'covers'; imported: number; duplicates: number; done: number; total: number }
  | { step: 'finished'; imported: number; duplicates: number; covers: number };

/** Import from Goodreads: pick the CSV, check what will be added, import, then fetch covers. */
export default function ImportScreen() {
  const [state, setState] = useState<Step>({ step: 'pick' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const stopCovers = useRef(false);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/reglages'));

  const pick = async () => {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: ['text/csv', 'text/comma-separated-values', 'application/vnd.ms-excel', 'text/plain'],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    setBusy(true);
    try {
      const text = await fetch(result.assets[0].uri).then((r) => r.text());
      const books = parseGoodreadsCsv(text);
      if (!books.length) throw new Error('aucun livre trouvé dans ce fichier.');
      setState({ step: 'preview', ...(await findDuplicates(books)) });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const runImport = async (fresh: GoodreadsBook[], duplicates: number) => {
    setError(null);
    setState({ step: 'importing', done: 0, total: fresh.length });
    try {
      await importBooks(fresh, (done) => setState({ step: 'importing', done, total: fresh.length }));
    } catch (e) {
      setError(`l'import s'est arrêté : ${e instanceof Error ? e.message : String(e)}. relance-le : les livres déjà importés seront ignorés.`);
      setState({ step: 'pick' });
      return;
    }
    // Covers: Goodreads doesn't export them, so look them up by ISBN.
    stopCovers.current = false;
    setState({ step: 'covers', imported: fresh.length, duplicates, done: 0, total: 0 });
    let covers = 0;
    try {
      covers = await fillCovers(
        (done, total) => setState({ step: 'covers', imported: fresh.length, duplicates, done, total }),
        () => stopCovers.current,
      );
    } catch {
      // Covers are a bonus: the books are already saved.
    }
    setState({ step: 'finished', imported: fresh.length, duplicates, covers });
  };

  return (
    <Screen
      top={<Header left={<IconButton icon="arrow-left" label="Retour" onPress={back} />} label="import goodreads" />}
    >
      <Highlight size={30} color={colors.green}>
        ton historique
      </Highlight>
      <Text style={styles.prompt}>on rapatrie tes livres de Goodreads.</Text>

      {state.step === 'pick' ? (
        <>
          <Card style={styles.card}>
            <Label style={{ fontSize: 10 }}>1 · exporter depuis goodreads</Label>
            <Body style={styles.steps}>
              {'sur goodreads.com (pas l’app) : My Books → Import and export (en bas à gauche) → Export Library. ' +
                'Goodreads prépare le fichier, puis un lien « Your export » apparaît : télécharge le fichier .csv.'}
            </Body>
            <Label style={{ fontSize: 10, marginTop: space.sm }}>2 · le choisir ici</Label>
            <Body style={styles.steps}>
              statuts, notes, dates de lecture, avis et séries sont repris. tu peux relancer l'import : les livres déjà
              là sont ignorés.
            </Body>
          </Card>
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Button onPress={pick} loading={busy}>
            choisir le fichier CSV
          </Button>
        </>
      ) : null}

      {state.step === 'preview' ? (
        <>
          <Card color={colors.pink} style={styles.card}>
            <Label style={{ fontSize: 10 }}>dans ce fichier</Label>
            <Text style={styles.big}>{plural(state.fresh.length + state.duplicates.length, 'livre')}</Text>
            <Body style={styles.steps}>
              {[
                plural(state.fresh.filter((b) => b.status === 'finished').length, 'lu', 'lus'),
                `${state.fresh.filter((b) => b.status === 'reading').length} en cours`,
                `${state.fresh.filter((b) => b.status === 'to_start').length} à lire`,
                plural(state.fresh.filter((b) => b.rating).length, 'note'),
                plural(state.fresh.filter((b) => b.review).length, 'avis', 'avis'),
              ].join(' · ')}
            </Body>
            {state.duplicates.length ? (
              <Body style={styles.steps}>
                {plural(state.duplicates.length, 'livre déjà dans ta biblio', 'livres déjà dans ta biblio')} :
                ignoré{state.duplicates.length > 1 ? 's' : ''}.
              </Body>
            ) : null}
          </Card>
          <View style={styles.preview}>
            {state.fresh.slice(0, 4).map((b) => (
              <Cover key={b.goodreadsId} title={b.title} width={70} />
            ))}
          </View>
          {state.fresh.length ? (
            <Button onPress={() => runImport(state.fresh, state.duplicates.length)}>
              {`importer ${plural(state.fresh.length, 'livre')}`}
            </Button>
          ) : (
            <Body bold>tout est déjà dans ta biblio ✦</Body>
          )}
          <TextLink onPress={() => setState({ step: 'pick' })} style={{ alignSelf: 'center' }}>
            choisir un autre fichier
          </TextLink>
        </>
      ) : null}

      {state.step === 'importing' ? (
        <Card style={styles.card}>
          <Label style={{ fontSize: 10 }}>import en cours</Label>
          <Text style={styles.big}>
            {state.done} / {state.total}
          </Text>
          <ProgressBar percent={(state.done / Math.max(1, state.total)) * 100} height={12} />
          <Body style={styles.steps}>garde l'app ouverte, ça ne prend qu'un instant.</Body>
        </Card>
      ) : null}

      {state.step === 'covers' ? (
        <Card color={colors.blue} style={styles.card}>
          <Label style={{ fontSize: 10 }}>{plural(state.imported, 'livre importé', 'livres importés')} ✓</Label>
          <Text style={styles.big}>je cherche les couvertures…</Text>
          {state.total ? (
            <>
              <ProgressBar percent={(state.done / state.total) * 100} height={12} />
              <Body style={styles.steps}>
                {state.done} / {state.total} · tu peux arrêter, je reprendrai à la prochaine fois.
              </Body>
            </>
          ) : null}
          <TextLink onPress={() => (stopCovers.current = true)}>arrêter là</TextLink>
        </Card>
      ) : null}

      {state.step === 'finished' ? (
        <>
          <Card color={colors.green} style={styles.card}>
            <Label style={{ fontSize: 10 }}>c'est fait</Label>
            <Text style={styles.big}>{plural(state.imported, 'livre importé', 'livres importés')}</Text>
            <Body style={styles.steps}>
              {[
                plural(state.covers, 'couverture trouvée', 'couvertures trouvées'),
                state.duplicates ? plural(state.duplicates, 'doublon ignoré', 'doublons ignorés') : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Body>
          </Card>
          <Sticker color={colors.pink} rotate={-4}>
            bienvenue chez toi ♡
          </Sticker>
          <Button onPress={() => router.replace('/biblio')}>voir ma biblio</Button>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  prompt: { fontFamily: fonts.serif, fontSize: 22, color: colors.ink },
  card: { padding: space.lg, gap: space.sm },
  steps: { fontSize: 12, lineHeight: 18 },
  big: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 29, color: colors.ink },
  preview: { flexDirection: 'row', gap: 12 },
});
