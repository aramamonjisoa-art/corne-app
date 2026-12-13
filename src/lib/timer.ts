import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

/**
 * Reading stopwatch for one reading, kept on the device so it keeps running
 * if you leave the screen or close the app in the middle of a session.
 */
type TimerState = { startedAt: number | null; accumulated: number };

const key = (readingId: string) => `corne.timer.${readingId}`;
const EMPTY: TimerState = { startedAt: null, accumulated: 0 };

export function useReadingTimer(readingId: string) {
  const [state, setState] = useState<TimerState>(EMPTY);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    AsyncStorage.getItem(key(readingId)).then((raw) => {
      if (raw) setState(JSON.parse(raw) as TimerState);
    });
  }, [readingId]);

  const running = state.startedAt != null;
  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [running]);

  const save = useCallback(
    (next: TimerState) => {
      setState(next);
      setNow(Date.now());
      AsyncStorage.setItem(key(readingId), JSON.stringify(next));
    },
    [readingId],
  );

  const elapsed = state.accumulated + (state.startedAt != null ? now - state.startedAt : 0);

  const toggle = () => {
    if (state.startedAt != null) save({ startedAt: null, accumulated: elapsed });
    else save({ startedAt: Date.now(), accumulated: state.accumulated });
  };

  const reset = () => {
    setState(EMPTY);
    AsyncStorage.removeItem(key(readingId));
  };

  return { elapsed, running, toggle, reset };
}
