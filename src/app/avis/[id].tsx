import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Cover } from '@/components/Cover';
import { Cherries } from '@/components/Decor';
import { Screen } from '@/components/Screen';
import { Stars } from '@/components/Stars';
import { Body, Card, ErrorText, Header, IconButton, inputStyle, Label, Loading, Pill, Sticker, TextLink } from '@/components/ui';
import { fetchReading, updateReading } from '@/lib/books';
import { formatRating } from '@/lib/format';
import type { ReadingWithBook } from '@/lib/types';
import { colors, fonts, space } from '@/theme/tokens';

const MAX = 5000;

/** Review editor, with an optional spoiler block blurred on the book page. */
export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [reading, setReading] = useState<ReadingWithBook | null>(null);
  const [review, setReview] = useState('');
  const [spoiler, setSpoiler] = useState<string | null>(null);
  const [favorite, setFavorite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchReading(id)
      .then((r) => {
        setReading(r);
        setReview(r.review ?? '');
        setSpoiler(r.review_spoiler);
        setFavorite(r.is_favorite);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [id]);

  const back = () => (router.canGoBack() ? router.back() : router.replace(`/livre/${id}`));

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await updateReading(id, {
        review: review.trim() || null,
        review_spoiler: spoiler?.trim() || null,
        is_favorite: favorite,
      });
      router.replace(`/livre/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const header = (
    <Header
      left={<IconButton icon="arrow-left" label="Retour" onPress={back} />}
      label="mon avis"
      right={
        <Pill selected onPress={save} disabled={busy || !reading} style={{ minHeight: 44 }}>
          {busy ? '…' : 'enregistrer'}
        </Pill>
      }
    />
  );

  if (!reading) {
    return <Screen top={header}>{error ? <ErrorText>oups : {error}</ErrorText> : <Loading />}</Screen>;
  }

  const { work, ...edition } = reading.edition;
  const length = review.length + (spoiler?.length ?? 0);

  return (
    <Screen top={header}>
      <View style={styles.book}>
        <Cover title={work.title} coverUrl={edition.cover_url} width={44} height={64} flat />
        <View>
          <Text style={styles.title}>{work.title}</Text>
          {reading.rating != null ? (
            <View style={styles.ratingRow}>
              <Stars rating={reading.rating} size={15} gap={2} />
              <Body bold style={{ fontSize: 12 }}>
                {formatRating(reading.rating)}
              </Body>
            </View>
          ) : null}
        </View>
      </View>

      <Card color={colors.pink} style={styles.card}>
        <Label style={{ fontSize: 10 }}>ce que j'en ai pensé</Label>
        <TextInput
          value={review}
          onChangeText={setReview}
          multiline
          maxLength={MAX}
          placeholder="qu'est-ce que tu en as pensé ?"
          placeholderTextColor={colors.inkSoft}
          style={styles.reviewInput}
          accessibilityLabel="ce que j'en ai pensé"
          autoFocus={!reading.review}
        />
        {spoiler != null ? (
          <View style={styles.spoiler}>
            <View style={styles.spoilerHeader}>
              <Label style={{ fontSize: 10 }}>bloc spoiler</Label>
              <TextLink onPress={() => setSpoiler(null)}>retirer</TextLink>
            </View>
            <TextInput
              value={spoiler}
              onChangeText={setSpoiler}
              multiline
              placeholder="ce qui gâcherait la surprise…"
              placeholderTextColor={colors.inkSoft}
              style={[inputStyle, styles.spoilerInput]}
              accessibilityLabel="bloc spoiler"
            />
            <Body style={{ fontSize: 10 }}>flouté sur la fiche, révélé au toucher</Body>
          </View>
        ) : null}
      </Card>

      <View style={styles.pills}>
        {spoiler == null ? <Pill onPress={() => setSpoiler('')}>+ bloc spoiler</Pill> : null}
        <Pill color={favorite ? colors.green : undefined} onPress={() => setFavorite(!favorite)}>
          {favorite ? '✓ coup de cœur ♡' : 'coup de cœur ♡'}
        </Pill>
      </View>
      <Body style={{ fontSize: 11, textAlign: 'right' }}>
        {length} / {MAX}
      </Body>
      {error ? <ErrorText>oups : {error}</ErrorText> : null}

      <View style={styles.footer}>
        <Sticker rotate={-4}>{'prends ton temps,\ntu pourras le modifier'}</Sticker>
        <View style={{ transform: [{ rotate: '-8deg' }] }}>
          <Cherries />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  book: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  title: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 26, color: colors.ink },
  ratingRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 5 },
  card: { padding: 14, gap: 12 },
  reviewInput: {
    fontFamily: fonts.serifItalic,
    fontSize: 19,
    lineHeight: 25,
    color: colors.ink,
    minHeight: 160,
    textAlignVertical: 'top',
    padding: 0,
  },
  spoiler: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.ink,
    borderRadius: 10,
    backgroundColor: colors.card,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 6,
  },
  spoilerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  spoilerInput: { minHeight: 70, textAlignVertical: 'top', fontSize: 16, borderWidth: 0, padding: 0 },
  pills: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: space.xl,
  },
});
