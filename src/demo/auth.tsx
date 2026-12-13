/**
 * Demo version of src/lib/auth.tsx: same API, backed by the fake client in
 * src/demo/supabase.ts. Also shows the "démo" badge over every screen.
 */
import type { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { DemoBadge } from '@/demo/DemoBadge';
import { supabase } from '@/demo/supabase';
import { colors, fonts } from '@/theme/tokens';

type AuthState = { session: Session | null; loading: boolean };

const AuthContext = createContext<AuthState>({ session: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState({ session, loading: false }));
    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  // On a computer, show the app at phone width, as it is meant to be used.
  const { width } = useWindowDimensions();
  const framed = width > 700;

  return (
    <AuthContext.Provider value={state}>
      <View style={framed ? styles.desk : styles.full}>
        {framed ? <Text style={styles.caption}>corne · démo cliquable avec des données fictives</Text> : null}
        <View style={framed ? styles.phone : styles.full}>
          {children}
          {framed ? null : <DemoBadge />}
        </View>
      </View>
    </AuthContext.Provider>
  );
}

const styles = StyleSheet.create({
  full: { flex: 1 },
  caption: { color: colors.onInk, fontFamily: fonts.mono, fontSize: 13, letterSpacing: 1, marginBottom: 12 },
  desk: { flex: 1, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', padding: 24 },
  phone: {
    flex: 1,
    width: '100%',
    maxWidth: 420,
    maxHeight: 900,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.paper,
  },
});

export function useAuth() {
  return useContext(AuthContext);
}

export function authErrorMessage(message: string): string {
  return message;
}
