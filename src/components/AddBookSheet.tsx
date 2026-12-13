import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Cover } from '@/components/Cover';
import { GridPaper } from '@/components/GridPaper';
import { Body, Button, ErrorText, Label, Pill, TextLink } from '@/components/ui';
import { addBook } from '@/lib/books';
import type { BookCandidate, ListKey, ReadingStatus } from '@/lib/types';
import { colors, fonts, radii, space } from '@/theme/tokens';

const CHOICES: { status: ReadingStatus; title: string; hint: string; color: string; button: string }[] = [
  { status: 'to_start', title: 'pile à lire', hint: 'je le lirai plus tard', color: colors.pink, button: 'ajouter à ma pile' },
  { status: 'reading', title: 'en cours', hint: "je l'ai commencé", color: colors.blue, button: 'commencer la lecture' },
  { status: 'finished', title: 'déjà lu', hint: 'on passe à la note', color: colors.green, button: 'passer à la note' },
];

const LISTS: { key: ListKey; label: string; color: string }[] = [
  { key: 'wishlist', label: 'wishlist', color: colors.pink },
  { key: 'interested', label: 'intéressé', color: colors.blue },
];

type Props = {
  book: BookCandidate;
  /** Shown above the title after a scan: "✓ trouvé · 978…" */
  scanned?: boolean;
  onCancel: () => void;
};

/**
 * Bottom sheet shown once a book is found (scan or search): pick a status
 * right away ("pile à lire" preselected) and save in one tap.
 */
export function AddBookSheet({ book, scanned, onCancel }: Props) {
  const [status, setStatus] = useState<ReadingStatus>('to_start');
  const [showLists, setShowLists] = useState(false);
  const [lists, setLists] = useState<ListKey[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const choice = CHOICES.find((c) => c.status === status)!;

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const id = await addBook(book, status, lists);
      if (status === 'reading') router.replace(`/progression/${id}`);
      else if (status === 'finished') router.replace(`/termine/${id}`);
      else router.replace('/biblio');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const meta = [
    book.authors.join(', '),
    book.publisher,
    book.pageCount ? `${book.pageCount} p.` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.sheet}>
      <GridPaper />
      <View style={styles.handle} />
      <View style={styles.book}>
        <Cover title={book.title} coverUrl={book.coverUrl} width={70} height={102} />
        <View style={{ flex: 1, minWidth: 0 }}>
          {scanned ? (
            <Label style={{ fontSize: 10, color: '#1F6B3A' }}>
              ✓ trouvé{book.isbn13 ? ` · ${book.isbn13}` : ''}
            </Label>
          ) : null}
          <Text style={styles.title} numberOfLines={3}>
            {book.title}
          </Text>
          <Body style={{ fontSize: 11, marginTop: 4 }}>{meta}</Body>
        </View>
      </View>

      <Text style={styles.question}>où on le range ?</Text>
      <View style={styles.choices}>
        {CHOICES.map((c) => {
          const selected = c.status === status;
          return (
            <Pressable
              key={c.status}
              onPress={() => setStatus(c.status)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.choice, { backgroundColor: c.color }, selected && styles.choiceSelected]}
            >
              <Text style={styles.choiceTitle}>{c.title}</Text>
              <Text style={styles.choiceHint}>{c.hint}</Text>
            </Pressable>
          );
        })}
      </View>

      {showLists ? (
        <View style={styles.row}>
          <Label style={{ fontSize: 10 }}>listes</Label>
          {LISTS.map((l) => {
            const selected = lists.includes(l.key);
            return (
              <Pill
                key={l.key}
                color={l.color}
                selected={selected}
                onPress={() => setLists(selected ? lists.filter((k) => k !== l.key) : [...lists, l.key])}
              >
                {selected ? '✓ ' : ''}
                {l.label}
              </Pill>
            );
          })}
        </View>
      ) : null}
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        {!showLists ? <Pill onPress={() => setShowLists(true)}>+ ajouter à une liste</Pill> : <View />}
        <TextLink onPress={onCancel}>pas le bon livre ?</TextLink>
      </View>

      {error ? <ErrorText>oups : {error}</ErrorText> : null}
      <Button onPress={save} loading={busy}>
        {choice.button}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.paper,
    borderTopWidth: 1.5,
    borderColor: colors.ink,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 26,
    gap: 14,
    overflow: 'hidden',
  },
  handle: { width: 44, height: 5, borderRadius: 9, backgroundColor: colors.ink, alignSelf: 'center' },
  book: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  title: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 23, color: colors.ink, marginTop: 4 },
  question: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  choices: { flexDirection: 'row', gap: 8 },
  choice: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: radii.card,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 3,
  },
  choiceSelected: { borderWidth: 3, marginTop: -1.5, marginBottom: -1.5 },
  choiceTitle: { fontFamily: fonts.display, fontSize: 13, color: colors.ink, textAlign: 'center' },
  choiceHint: { fontFamily: fonts.mono, fontSize: 10, lineHeight: 12, color: colors.ink, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
});
