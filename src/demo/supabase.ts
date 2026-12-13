/**
 * Demo stand-in for the Supabase client: only the auth calls the screens
 * make, answered on the device. Any account details are accepted and
 * nothing leaves the browser. Data goes through src/demo/books.ts instead.
 */
import type { Session } from '@supabase/supabase-js';

type AuthEvent = 'SIGNED_IN' | 'SIGNED_OUT' | 'USER_UPDATED';
type Listener = (event: AuthEvent, session: Session | null) => void;

export const DEMO_EMAIL = 'lecteur@demo.corne';

function fakeSession(email: string): Session {
  const now = Math.floor(Date.now() / 1000);
  return {
    access_token: 'demo',
    refresh_token: 'demo',
    token_type: 'bearer',
    expires_in: 3600 * 24,
    expires_at: now + 3600 * 24,
    user: {
      id: 'demo-user',
      email,
      aud: 'authenticated',
      app_metadata: {},
      user_metadata: {},
      created_at: new Date().toISOString(),
    },
  } as Session;
}

// The demo opens already signed in, so visitors land on the app itself.
let current: Session | null = fakeSession(DEMO_EMAIL);
const listeners = new Set<Listener>();

function emit(event: AuthEvent, session: Session | null) {
  current = session;
  listeners.forEach((l) => l(event, session));
}

const wait = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

type Credentials = { email: string; password: string };

export const supabase = {
  auth: {
    async getSession() {
      return { data: { session: current }, error: null };
    },
    onAuthStateChange(callback: Listener) {
      listeners.add(callback);
      return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
    },
    async signInWithPassword({ email }: Credentials) {
      await wait();
      const session = fakeSession(email);
      emit('SIGNED_IN', session);
      return { data: { session, user: session.user }, error: null };
    },
    async signUp(credentials: Credentials) {
      return supabase.auth.signInWithPassword(credentials);
    },
    async resetPasswordForEmail(_email: string, _options?: { redirectTo?: string }) {
      await wait();
      return { data: {}, error: null };
    },
    async updateUser(_attributes: { password?: string }) {
      await wait();
      return { data: { user: current?.user ?? null }, error: null };
    },
    async signOut() {
      emit('SIGNED_OUT', null);
      return { error: null };
    },
  },
  /** Never reached in the demo: every query goes through src/demo/books.ts. */
  from(table: string): never {
    throw new Error(`démo : la table ${table} n'est pas disponible.`);
  },
};
