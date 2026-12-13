/**
 * Offline support.
 *
 * - Reads: every successful query is kept on the device; without network,
 *   the last copy is shown instead of an error.
 * - Writes: reading sessions and changes to a reading (status, rating,
 *   review, favourite) made without network wait in a queue on the device
 *   and are sent as soon as the network is back.
 *
 * On the web, localStorage backs AsyncStorage; Safari may clear it for a
 * web app left unused for weeks, which is why the cloud stays the reference.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import type { Reading, ReadingSession } from '@/lib/types';

const CACHE_PREFIX = 'corne.cache.';
const QUEUE_KEY = 'corne.queue';

// Network state -----------------------------------------------------------------

type SyncState = { online: boolean; pending: number; syncing: boolean };
let state: SyncState = { online: true, pending: 0, syncing: false };
const listeners = new Set<(s: SyncState) => void>();

function setState(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
}

/** Online / offline, writes waiting to be sent, sync in progress. */
export function useSyncState(): SyncState {
  const [current, setCurrent] = useState(state);
  useEffect(() => {
    listeners.add(setCurrent);
    return () => {
      listeners.delete(setCurrent);
    };
  }, []);
  return current;
}

/** True for "no network" failures, as opposed to errors from the server. */
export function isNetworkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /failed to fetch|network request failed|networkerror|load failed|fetch failed|internet/i.test(message);
}

/** Records that a request reached the server, or failed for lack of network. */
function markOnline(online: boolean) {
  if (state.online !== online) setState({ online });
  if (online && state.pending > 0 && !state.syncing) void flushQueue();
}

// Cached reads ------------------------------------------------------------------

/**
 * Runs a query and keeps its result on the device. Without network, returns
 * the last kept result (or rethrows if there is none).
 */
export async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const fetchAndKeep = async () => {
    const value = await load();
    markOnline(true);
    AsyncStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value)).catch(() => {});
    return value;
  };
  const kept = async () => {
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + key);
    return raw == null ? undefined : (JSON.parse(raw) as T);
  };

  // Already known to be offline: answer from the device right away (Supabase
  // retries for ~7 s before giving up) and try the network in the background.
  if (!isOnlineNow()) {
    const value = await kept();
    if (value !== undefined) {
      fetchAndKeep().catch(() => {});
      return value;
    }
  }

  try {
    return await fetchAndKeep();
  } catch (error) {
    if (!isNetworkError(error)) throw error;
    markOnline(false);
    const value = await kept();
    if (value === undefined) throw new Error('pas de réseau, et cette page n’a pas encore été ouverte en ligne.');
    return value;
  }
}

function isOnlineNow() {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return state.online;
}

/** Forgets every kept result (on sign-out). */
export async function clearOfflineData() {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(CACHE_PREFIX) || k === QUEUE_KEY));
  setState({ pending: 0 });
}

// Write queue -------------------------------------------------------------------

export type QueuedSession = Omit<ReadingSession, 'id' | 'user_id' | 'created_at'>;

type QueuedWrite =
  | { kind: 'session'; id: string; row: QueuedSession }
  | { kind: 'reading'; id: string; readingId: string; patch: Partial<Reading> };

async function readQueue(): Promise<QueuedWrite[]> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  return raw ? (JSON.parse(raw) as QueuedWrite[]) : [];
}

async function writeQueue(queue: QueuedWrite[]) {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  setState({ pending: queue.length });
}

const localId = () => `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Sends a write now, or queues it when there is no network. Server errors
 * (not network) are still thrown so the screen can show them.
 */
async function sendOrQueue(write: QueuedWrite, send: () => Promise<void>) {
  try {
    await send();
    markOnline(true);
  } catch (error) {
    if (!isNetworkError(error)) throw error;
    markOnline(false);
    await writeQueue([...(await readQueue()), write]);
  }
}

export function queueSession(row: QueuedSession, send: () => Promise<void>) {
  return sendOrQueue({ kind: 'session', id: localId(), row }, send);
}

export function queueReadingPatch(readingId: string, patch: Partial<Reading>, send: () => Promise<void>) {
  return sendOrQueue({ kind: 'reading', id: localId(), readingId, patch }, send);
}

/** Sessions still waiting to be sent, shaped like saved ones. */
export async function pendingSessions(): Promise<ReadingSession[]> {
  return (await readQueue())
    .filter((w): w is Extract<QueuedWrite, { kind: 'session' }> => w.kind === 'session')
    .map((w) => ({ ...w.row, id: w.id, user_id: '', created_at: w.row.occurred_at }));
}

/** Changes to readings still waiting to be sent, merged by reading id. */
export async function pendingReadingPatches(): Promise<Map<string, Partial<Reading>>> {
  const patches = new Map<string, Partial<Reading>>();
  for (const w of await readQueue()) {
    if (w.kind === 'reading') patches.set(w.readingId, { ...patches.get(w.readingId), ...w.patch });
  }
  return patches;
}

/** Sends the queued writes in order; stops at the first network failure. */
export async function flushQueue(): Promise<void> {
  if (state.syncing) return;
  let queue = await readQueue();
  setState({ pending: queue.length });
  if (!queue.length) return;
  setState({ syncing: true });
  try {
    while (queue.length) {
      const write = queue[0];
      const { error } =
        write.kind === 'session'
          ? await supabase.from('reading_sessions').insert(write.row)
          : await supabase.from('readings').update(write.patch).eq('id', write.readingId);
      if (error && isNetworkError(error.message)) {
        markOnline(false);
        break;
      }
      // Sent, or refused by the server (e.g. the book was deleted meanwhile): drop it.
      queue = queue.slice(1);
      await writeQueue(queue);
    }
    if (!queue.length) markOnline(true);
  } finally {
    setState({ syncing: false });
  }
}

/** Starts syncing on launch, when the network comes back and when the app returns to the foreground. */
let started = false;
export function startOfflineSync() {
  if (started) return;
  started = true;
  void flushQueue();
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    setState({ online: navigator.onLine });
    window.addEventListener('online', () => {
      setState({ online: true });
      void flushQueue();
    });
    window.addEventListener('offline', () => setState({ online: false }));
  }
  AppState.addEventListener('change', (s) => {
    if (s === 'active') void flushQueue();
  });
}
