import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AddTabs } from '@/components/AddTabs';
import { Cover, generatedCoverUrl, MANUAL_COVER_COLORS } from '@/components/Cover';
import { Screen } from '@/components/Screen';
import { Button, ErrorText, Field, Header, IconButton, Label, Pill } from '@/components/ui';
import { addBook } from '@/lib/books';
import { normalizeIsbn } from '@/lib/lookup';
import type { EditionFormat, ReadingStatus } from '@/lib/types';
import { colors } from '@/theme/tokens';

const STATUSES: { key: ReadingStatus; label: string }[] = [
  { key: 'to_start', label: 'pile à lire' },
  { key: 'reading', label: 'en cours' },
  { key: 'finished', label: 'déjà lu' },
];

/** Add a book by hand, with a generated cover. */
export default function ManualScreen() {
  const params = useLocalSearchParams<{ isbn?: string; title?: string }>();
  const [title, setTitle] = useState(params.title ?? '');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('');
  const [format, setFormat] = useState<EditionFormat>('paper');
  const [series, setSeries] = useState('');
  const [volume, setVolume] = useState('');
  const [publisher, setPublisher] = useState('');
  const [isbn, setIsbn] = useState(params.isbn ?? '');
  const [status, setStatus] = useState<ReadingStatus>('to_start');
  const [color, setColor] = useState(MANUAL_COVER_COLORS[0].color);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    const pageCount = Number(pages);
    if (!title.trim() || !author.trim()) return setError('il faut au moins un titre et un·e auteur·rice.');
    if (!Number.isInteger(pageCount) || pageCount <= 0) return setError('indique le nombre de pages.');
    const isbn13 = isbn.trim() ? normalizeIsbn(isbn) : null;
    if (isbn.trim() && !isbn13) return setError("cet ISBN n'a pas l'air valide.");
    const position = volume.trim() ? Number(volume.replace(',', '.')) : null;

    setBusy(true);
    try {
      const id = await addBook(
        {
          title: title.trim(),
          authors: author.split(/[,&]/).map((a) => a.trim()).filter(Boolean),
          publisher: publisher.trim() || null,
          publishedDate: null,
          pageCount,
          isbn13,
          isbn10: null,
          coverUrl: generatedCoverUrl(color),
          description: null,
          genres: [],
          language: null,
          format,
          source: 'manual',
          sourceId: null,
          seriesName: series.trim() || null,
          seriesPosition: position != null && !Number.isNaN(position) ? position : null,
        },
        status,
      );
      if (status === 'reading') router.replace(`/progression/${id}`);
      else if (status === 'finished') router.replace(`/termine/${id}`);
      else router.replace('/biblio');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <Screen
      top={
        <Header
          left={<IconButton icon="arrow-left" label="Retour" onPress={() => router.replace('/ajout')} />}
          label="saisie manuelle"
          right={<View style={{ width: 44 }} />}
        />
      }
      footer={
        <>
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Button onPress={save} loading={busy}>
            ajouter à ma biblio
          </Button>
        </>
      }
    >
      <AddTabs active="manual" />

      <View style={styles.coverRow}>
        <Cover title={title || 'mon livre'} coverUrl={generatedCoverUrl(color)} width={76} height={110} />
        <View style={{ gap: 7 }}>
          <Label style={{ fontSize: 10 }}>couverture générée</Label>
          <View style={styles.swatches}>
            {MANUAL_COVER_COLORS.map((c) => (
              <Pressable
                key={c.color}
                onPress={() => setColor(c.color)}
                hitSlop={7}
                accessibilityRole="radio"
                accessibilityState={{ selected: color === c.color }}
                accessibilityLabel={`Couleur ${c.label}`}
                style={[styles.swatch, { backgroundColor: c.color, borderWidth: color === c.color ? 3 : 1.5 }]}
              />
            ))}
          </View>
        </View>
      </View>

      <Field label="titre *" value={title} onChangeText={setTitle} />
      <Field label="auteur·rice *" value={author} onChangeText={setAuthor} placeholder="Prénom Nom" />
      <View style={styles.row}>
        <Field
          label="pages *"
          value={pages}
          onChangeText={setPages}
          placeholder="320"
          keyboardType="number-pad"
          style={{ flex: 1 }}
        />
        <View style={{ flex: 1, gap: 5 }}>
          <Label style={{ fontSize: 10 }}>format</Label>
          <View style={styles.row}>
            <Pill selected={format === 'paper'} onPress={() => setFormat('paper')} style={styles.grow}>
              papier
            </Pill>
            <Pill selected={format === 'ebook'} onPress={() => setFormat('ebook')} style={styles.grow}>
              ebook
            </Pill>
          </View>
        </View>
      </View>
      <View style={styles.row}>
        <Field label="série" value={series} onChangeText={setSeries} placeholder="optionnel" style={{ flex: 2 }} />
        <Field
          label="tome"
          value={volume}
          onChangeText={setVolume}
          placeholder="—"
          keyboardType="decimal-pad"
          style={{ flex: 1 }}
        />
      </View>
      <View style={styles.row}>
        <Field label="éditeur" value={publisher} onChangeText={setPublisher} placeholder="optionnel" style={{ flex: 1 }} />
        <Field
          label="ISBN"
          value={isbn}
          onChangeText={setIsbn}
          placeholder="optionnel"
          keyboardType="number-pad"
          style={{ flex: 1 }}
        />
      </View>
      <View style={{ gap: 5 }}>
        <Label style={{ fontSize: 10 }}>statut</Label>
        <View style={styles.row}>
          {STATUSES.map((s) => (
            <Pill
              key={s.key}
              color={status === s.key ? colors.pink : undefined}
              style={status === s.key ? styles.selectedStatus : undefined}
              onPress={() => setStatus(s.key)}
            >
              {s.label}
            </Pill>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  coverRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  swatches: { flexDirection: 'row', gap: 7 },
  swatch: { width: 30, height: 30, borderRadius: 99, borderColor: colors.ink },
  row: { flexDirection: 'row', gap: 10 },
  grow: { flex: 1, minHeight: 42 },
  selectedStatus: { borderWidth: 3 },
});
