import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { AddBookSheet } from '@/components/AddBookSheet';
import { AddTabs, closeAdd } from '@/components/AddTabs';
import { Cover } from '@/components/Cover';
import { Cherries } from '@/components/Decor';
import { Screen } from '@/components/Screen';
import { Body, Card, Empty, ErrorText, Header, Highlight, IconButton, inputStyle, Label, Loading, Pill, TextLink } from '@/components/ui';
import { fetchOwnedKeys, ownedKey } from '@/lib/books';
import { searchBooks, SearchResult } from '@/lib/lookup';
import type { BookCandidate } from '@/lib/types';
import { colors, fonts } from '@/theme/tokens';

const SOURCE_LABEL = { google_books: 'Google Books', open_library: 'Open Library' };

/** Add a book: search by title, author or ISBN. */
export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [owned, setOwned] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<BookCandidate | null>(null);

  useEffect(() => {
    fetchOwnedKeys().then(setOwned).catch(() => {});
  }, []);

  // Search as you type, after a short pause.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResult(null);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      searchBooks(q)
        .then((r) => !cancelled && (setResult(r), setError(null)))
        .catch((e) => !cancelled && setError(e instanceof Error ? e.message : String(e)))
        .finally(() => !cancelled && setSearching(false));
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const isOwned = (book: BookCandidate) => ownedKey(book).some((k) => owned.has(k));

  return (
    <View style={{ flex: 1 }}>
      <Screen
        top={
          <Header
            left={<IconButton icon="x" label="Fermer" onPress={closeAdd} />}
            label="ajouter un livre"
            right={<View style={{ width: 44 }} />}
          />
        }
      >
        <Highlight size={30} color={colors.blue}>
          ajoute un livre
        </Highlight>
        <AddTabs active="search" />
        <View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="titre, auteur·rice ou ISBN"
            placeholderTextColor={colors.inkSoft}
            style={[inputStyle, { paddingLeft: 40 }]}
            autoFocus
            returnKeyType="search"
            accessibilityLabel="titre, auteur·rice ou ISBN"
          />
          <Feather name="search" size={18} color={colors.ink} style={styles.searchIcon} />
        </View>

        {searching ? <Loading /> : null}
        {error ? <ErrorText>la recherche ne répond pas : {error}</ErrorText> : null}

        {result && !searching ? (
          result.books.length ? (
            <>
              <Label style={{ fontSize: 10 }}>
                {result.books.length} résultat{result.books.length > 1 ? 's' : ''} ·{' '}
                {result.source ? SOURCE_LABEL[result.source] : ''}
              </Label>
              {result.books.map((book, i) => (
                <Card key={`${book.sourceId}-${i}`} style={styles.result} onPress={() => setPicked(book)}>
                  <Cover title={book.title} coverUrl={book.coverUrl} width={48} height={70} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.title} numberOfLines={2}>
                      {book.title}
                    </Text>
                    <Body style={{ fontSize: 11, marginTop: 4 }} numberOfLines={1}>
                      {[book.authors.join(', '), book.publishedDate?.slice(0, 4), book.pageCount ? `${book.pageCount} p.` : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </Body>
                    {book.publisher ? (
                      <Body style={{ fontSize: 11, marginTop: 2 }} numberOfLines={1}>
                        {book.publisher}
                      </Body>
                    ) : null}
                  </View>
                  {isOwned(book) ? (
                    <Pill small color={colors.green}>
                      déjà dans ta biblio
                    </Pill>
                  ) : (
                    <IconButton icon="plus" label={`Ajouter ${book.title}`} color={colors.pink} onPress={() => setPicked(book)} />
                  )}
                </Card>
              ))}
            </>
          ) : (
            <Empty
              text={`rien trouvé pour « ${query.trim()} ».`}
              action="le saisir à la main"
              onAction={() => router.replace({ pathname: '/ajout/manuel', params: { title: query.trim() } })}
            />
          )
        ) : null}

        <TextLink onPress={() => router.replace('/ajout/manuel')} style={styles.manual}>
          pas trouvé ? le saisir à la main →
        </TextLink>
        {!result && !searching ? (
          <View style={styles.cherries}>
            <Cherries size={40} />
          </View>
        ) : null}
      </Screen>

      {picked ? (
        <>
          <View style={styles.backdrop} onTouchEnd={() => setPicked(null)} />
          <AddBookSheet book={picked} onCancel={() => setPicked(null)} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  searchIcon: { position: 'absolute', left: 13, top: 13 },
  result: { padding: 10, flexDirection: 'row', gap: 12, alignItems: 'center' },
  title: { fontFamily: fonts.serif, fontSize: 17, lineHeight: 19, color: colors.ink },
  manual: { alignSelf: 'center', marginTop: 6 },
  cherries: { alignSelf: 'flex-end', marginRight: 6, marginTop: 30, transform: [{ rotate: '12deg' }] },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(26,26,26,0.45)' },
});
