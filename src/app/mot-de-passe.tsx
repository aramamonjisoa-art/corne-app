import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { Body, Button, ErrorText, Field, Header, Highlight, IconButton } from '@/components/ui';
import { authErrorMessage } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { colors, fonts } from '@/theme/tokens';

/** Choose a new password (from the settings, or from the "forgot password" e-mail). */
export default function NewPasswordScreen() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/reglages'));

  const save = async () => {
    setError(null);
    if (password.length < 6) return setError('au moins 6 caractères, s’il te plaît.');
    if (password !== confirm) return setError('les deux mots de passe ne sont pas pareils.');
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError(authErrorMessage(updateError.message));
    else setDone(true);
  };

  return (
    <Screen
      top={<Header left={<IconButton icon="arrow-left" label="Retour" onPress={back} />} label="mot de passe" />}
      footer={
        done ? (
          <Button onPress={() => router.replace('/')}>retour à l'accueil</Button>
        ) : (
          <Button onPress={save} loading={busy}>
            enregistrer
          </Button>
        )
      }
    >
      <Highlight size={30} color={colors.blue}>
        nouveau mot de passe
      </Highlight>
      <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }}>
        {done ? "c'est fait, il est enregistré." : 'choisis-en un que tu retiendras.'}
      </Text>
      {!done ? (
        <>
          <Field
            label="nouveau mot de passe"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <Field
            label="encore une fois"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={save}
          />
        </>
      ) : null}
      {error ? <ErrorText>{error}</ErrorText> : null}
      {done ? <Body>tu pourras t'en servir à ta prochaine connexion.</Body> : null}
    </Screen>
  );
}
