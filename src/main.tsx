import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// Safely register offline Service Worker in production web/PWA builds
// (skipped in dev HMR and inside native Capacitor APK shells which already bundle assets locally).
if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const cap = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  const isNative = Boolean(cap?.isNativePlatform?.());
  if (!isNative) {
    window.addEventListener('load', () => {
      try {
        navigator.serviceWorker
          .register('./sw.js', { scope: './' })
          .then((registration) => {
            // Silently check for updated offline assets on launch
            void registration.update().catch(() => {});
          })
          .catch(() => {
            // Ignore registration failures in restricted iframes or private browsing
          });
      } catch {
        // Ignore if serviceWorker access is blocked
      }
    });
  }
}

