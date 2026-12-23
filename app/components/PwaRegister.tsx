'use client';

import { useEffect } from 'react';

export default function PwaRegister() {
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      window.__pwaPrompt = e as Window['__pwaPrompt'];
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  return null;
}
