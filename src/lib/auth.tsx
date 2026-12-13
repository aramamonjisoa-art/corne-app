import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { router } from 'expo-router';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { clearOfflineData, isNetworkError, startOfflineSync } from '@/lib/offline';
import { supabase } from '@/lib/supabase';

/** Where supabase-js keeps the session: sb-<project ref>-auth-token. */
const SESSION_KEY = `sb-${new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname.split('.')[0]}-auth-token`;

/**
 * Without network, an expired session can't be refreshed and supabase-js
 * returns none. Keep using the stored one so the app still opens offline;
 * it is refreshed as soon as the network is back.
 */
async function storedSession(): Promise<Session | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

type AuthState = {
  session: Session | null;
  /** True until the stored session has been read from the device. */
  loading: boolean;
};

const AuthContext = createContext<AuthState>({ session: null, loading: true });

/** Keeps the Supabase session in React state for the whole app. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true });

  useEffect(() => {
    startOfflineSync();
    supabase.auth.getSession().then(async ({ data, error }) => {
      let session = data.session;
      if (!session && error && isNetworkError(error.message)) session = await storedSession();
      setState({ session, loading: false });
    });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') void clearOfflineData();
      setState({ session, loading: false });
      // Back from the "forgot password" e-mail: go straight to the new password screen.
      if (event === 'PASSWORD_RECOVERY') {
        setTimeout(() => router.replace('/mot-de-passe'), 0);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/** Supabase auth errors, in Corne's words. */
export function authErrorMessage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return "e-mail ou mot de passe incorrect.";
  if (m.includes('email not confirmed')) return "confirme d'abord ton e-mail (regarde tes mails).";
  if (m.includes('already registered')) return 'un compte existe déjà avec cet e-mail.';
  if (m.includes('password should be')) return 'le mot de passe doit faire au moins 6 caractères.';
  if (m.includes('rate limit')) return 'trop de tentatives, réessaie dans quelques minutes.';
  if (m.includes('network') || m.includes('fetch')) return 'pas de réseau, réessaie quand tu es connecté·e.';
  return message;
}
