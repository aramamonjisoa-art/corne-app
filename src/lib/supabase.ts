import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import type { Database } from '@/lib/database.types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. See .env.',
  );
}

// During the web static render there is no window, so no storage either.
const isServer = Platform.OS === 'web' && typeof window === 'undefined';

/**
 * Single Supabase client for the whole app. The session is kept on the
 * device (AsyncStorage on iOS, localStorage on the web) so you stay signed in.
 */
export const supabase = createClient<Database>(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: isServer ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: !isServer,
    // On the web, the "forgot password" e-mail link lands back in the app
    // with the session in the URL; read it so you can pick a new password.
    detectSessionInUrl: Platform.OS === 'web' && !isServer,
  },
});
