import { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { Cherries, Logo, Ticker } from '@/components/Decor';
import { Screen } from '@/components/Screen';
import { Body, Button, Card, ErrorText, Highlight, Label, Sticker, TextLink } from '@/components/ui';
import { authErrorMessage } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { colors, fonts, space } from '@/theme/tokens';

type Mode = 'signIn' | 'signUp';

/** Sign in with e-mail and password (no magic link: it would open Safari, not the web app). */
export default function SignInScreen() {
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setInfo(null);
    if (!email.trim() || !password) {
      setError('il faut ton e-mail et ton mot de passe.');
      return;
    }
    setBusy(true);
    const credentials = { email: email.trim(), password };
    const { data, error: authError } =
      mode === 'signIn'
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp(credentials);
    setBusy(false);
    if (authError) setError(authErrorMessage(authError.message));
    else if (mode === 'signUp' && !data.session) setInfo('compte créé : confirme-le avec le lien reçu par mail.');
  };

  const forgot = async () => {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError("écris d'abord ton e-mail, je t'envoie un lien.");
      return;
    }
    const redirectTo =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? `${window.location.origin}/mot-de-passe`
        : undefined;
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (resetError) setError(authErrorMessage(resetError.message));
    else setInfo('un lien pour choisir un nouveau mot de passe t’attend dans ta boîte mail.');
  };

  return (
    <Screen top={<Ticker items={['un peu chaque jour', 'une page à la fois']} />} padded={false}>
      <View style={styles.content}>
        <View style={styles.brand}>
          <Logo size={52} />
          <Sticker color={colors.green} rotate={7} style={{ marginTop: 6 }}>
            {'carnet de lecture\ndepuis 2026'}
          </Sticker>
        </View>
        <View style={styles.cherries}>
          <Cherries />
        </View>

        <View style={{ gap: space.sm }}>
          <Highlight size={44}>{mode === 'signIn' ? 're-bonjour' : 'bienvenue'}</Highlight>
          <Text style={styles.prompt}>{mode === 'signIn' ? "ta pile t'attend." : 'on ouvre ton carnet ?'}</Text>
        </View>

        <Card style={styles.form}>
          <View style={styles.field}>
            <Label>e-mail</Label>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="toi@exemple.fr"
              placeholderTextColor={colors.inkSoft}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              accessibilityLabel="e-mail"
            />
          </View>
          <View style={styles.field}>
            <Label>mot de passe</Label>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
              textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
              onSubmitEditing={submit}
              accessibilityLabel="mot de passe"
            />
          </View>
          {error ? <ErrorText>{error}</ErrorText> : null}
          {info ? <Body bold>{info}</Body> : null}
          <Button onPress={submit} loading={busy} style={{ marginTop: space.xs }}>
            {mode === 'signIn' ? 'se connecter' : 'créer mon compte'}
          </Button>
          {mode === 'signIn' ? (
            <TextLink onPress={forgot} style={styles.centered}>
              mot de passe oublié ?
            </TextLink>
          ) : null}
        </Card>

        <TextLink
          onPress={() => {
            setMode(mode === 'signIn' ? 'signUp' : 'signIn');
            setError(null);
            setInfo(null);
          }}
          style={styles.centered}
        >
          {mode === 'signIn' ? 'pas encore de compte ? en créer un' : "j'ai déjà un compte"}
        </TextLink>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, paddingTop: 44, gap: 28 },
  brand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cherries: { position: 'absolute', right: 40, top: 150, transform: [{ rotate: '-10deg' }] },
  prompt: { fontFamily: fonts.serif, fontSize: 26, color: colors.ink },
  form: { padding: 20, gap: 14 },
  field: { gap: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 12,
    backgroundColor: colors.card,
    paddingVertical: 11,
    paddingHorizontal: 12,
    fontFamily: fonts.mono,
    fontSize: 16,
    color: colors.ink,
  },
  centered: { alignSelf: 'center', textAlign: 'center' },
});
