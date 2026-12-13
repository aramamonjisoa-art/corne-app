import { Platform } from 'react-native';

/**
 * Registers public/sw.js in production web builds, so the installed web app
 * opens without network. Skipped in development to avoid stale code.
 */
export function registerServiceWorker() {
  if (Platform.OS !== 'web' || __DEV__) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const register = () =>
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Not fatal: the app still works online.
    });
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
