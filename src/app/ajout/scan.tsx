import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddBookSheet } from '@/components/AddBookSheet';
import { AddTabs, closeAdd } from '@/components/AddTabs';
import { GridPaper } from '@/components/GridPaper';
import { Body, Button, ErrorText, IconButton, inputStyle, Pill, TextLink } from '@/components/ui';
import { lookupIsbn, normalizeIsbn } from '@/lib/lookup';
import type { BookCandidate } from '@/lib/types';
import { colors, fonts, space } from '@/theme/tokens';

type State =
  | { step: 'scanning' }
  | { step: 'looking'; isbn: string }
  | { step: 'found'; book: BookCandidate }
  | { step: 'notFound'; isbn: string };

/**
 * ISBN scan. expo-camera reads the EAN-13 barcode natively in Expo Go, and
 * in the browser through its ZXing-based fallback (iOS Safari has no
 * built-in barcode reader). The ISBN is then looked up in Google Books,
 * then Open Library.
 */
export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [state, setState] = useState<State>({ step: 'scanning' });
  const [torch, setTorch] = useState(false);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);

  const lookup = async (isbn: string) => {
    handled.current = true;
    setError(null);
    setState({ step: 'looking', isbn });
    try {
      const book = await lookupIsbn(isbn);
      setState(book ? { step: 'found', book } : { step: 'notFound', isbn });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setState({ step: 'notFound', isbn });
    }
  };

  const rescan = () => {
    handled.current = false;
    setState({ step: 'scanning' });
  };

  const onScanned = ({ data }: { data: string }) => {
    if (handled.current) return;
    const isbn = normalizeIsbn(data);
    // Only book barcodes (EAN-13 starting with 978 or 979) are ISBNs.
    if (isbn) lookup(isbn);
  };

  const granted = permission?.granted;

  return (
    <View style={styles.root}>
      <View style={styles.stripes} />
      {granted ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          active={state.step === 'scanning'}
          barcodeScannerSettings={{ barcodeTypes: ['ean13'] }}
          onBarcodeScanned={state.step === 'scanning' ? onScanned : undefined}
        />
      ) : null}

      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={styles.header}>
          <IconButton icon="x" label="Fermer" onPress={closeAdd} />
          {granted && Platform.OS !== 'web' ? (
            <Pill selected={torch} onPress={() => setTorch(!torch)}>
              lampe
            </Pill>
          ) : null}
        </View>

        <View style={styles.tabs}>
          <AddTabs active="scan" />
        </View>

        <View style={styles.frame}>
          {!granted ? (
            <View style={styles.permission}>
              <Body style={{ textAlign: 'center', fontSize: 12 }}>
                {permission?.canAskAgain === false
                  ? 'la caméra est bloquée pour corne. autorise-la dans les réglages de ton téléphone.'
                  : 'corne a besoin de la caméra pour lire le code-barres.'}
              </Body>
              {permission?.canAskAgain !== false ? (
                <Pill color={colors.pink} onPress={requestPermission}>
                  autoriser la caméra
                </Pill>
              ) : null}
            </View>
          ) : (
            <View style={styles.laser} />
          )}
        </View>
        <Text style={styles.aim}>VISE LE CODE-BARRES AU DOS DU LIVRE</Text>

        {state.step === 'scanning' ? (
          <View style={styles.typed}>
            <TextInput
              value={typed}
              onChangeText={setTyped}
              placeholder="ou tape l'ISBN"
              placeholderTextColor={colors.inkSoft}
              keyboardType="number-pad"
              style={[inputStyle, { flex: 1 }]}
              onSubmitEditing={() => {
                const isbn = normalizeIsbn(typed);
                if (isbn) lookup(isbn);
                else setError('ce numéro ne ressemble pas à un ISBN.');
              }}
              accessibilityLabel="ISBN"
            />
            <Pill
              color={colors.pink}
              onPress={() => {
                const isbn = normalizeIsbn(typed);
                if (isbn) lookup(isbn);
                else setError('ce numéro ne ressemble pas à un ISBN.');
              }}
            >
              chercher
            </Pill>
          </View>
        ) : null}
        {error && state.step === 'scanning' ? (
          <View style={{ paddingHorizontal: 20 }}>
            <ErrorText>{error}</ErrorText>
          </View>
        ) : null}
      </SafeAreaView>

      {state.step === 'looking' ? (
        <View style={styles.sheet}>
          <GridPaper />
          <View style={styles.handle} />
          <View style={styles.lookingRow}>
            <ActivityIndicator color={colors.ink} />
            <Body bold>je cherche {state.isbn}…</Body>
          </View>
        </View>
      ) : null}

      {state.step === 'notFound' ? (
        <View style={styles.sheet}>
          <GridPaper />
          <View style={styles.handle} />
          <Text style={styles.sheetTitle}>pas trouvé dans les bases de livres</Text>
          <Body style={{ fontSize: 12 }}>
            ISBN {state.isbn}. {error ? `(${error}) ` : ''}tu peux le saisir à la main, l'ISBN est déjà rempli.
          </Body>
          <Button
            onPress={() => router.replace({ pathname: '/ajout/manuel', params: { isbn: state.isbn } })}
          >
            le saisir à la main
          </Button>
          <TextLink onPress={rescan} style={{ alignSelf: 'center' }}>
            scanner un autre livre
          </TextLink>
        </View>
      ) : null}

      {state.step === 'found' ? <AddBookSheet book={state.book} scanned onCancel={rescan} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink },
  stripes: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#262626' },
  header: {
    paddingHorizontal: 18,
    paddingVertical: space.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tabs: { paddingHorizontal: 20 },
  frame: {
    marginTop: 28,
    alignSelf: 'center',
    width: 280,
    height: 170,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: colors.pink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laser: { position: 'absolute', left: 14, right: 14, top: '50%', height: 2, backgroundColor: colors.cherry },
  permission: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 15,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
    gap: space.md,
  },
  aim: {
    color: colors.onInk,
    textAlign: 'center',
    fontFamily: fonts.monoBold,
    fontSize: 12,
    letterSpacing: 1,
    marginTop: 16,
  },
  typed: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 20, marginTop: 24 },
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
  lookingRow: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: space.lg },
  sheetTitle: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
});
