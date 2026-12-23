'use client';

import type { VariantId } from '@/lib/variants';

interface Props {
  variant: VariantId;
  variantName: string;
  kind: 'desktop' | 'android';
  className?: string;
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

declare global {
  interface Window {
    __pwaPrompt?: InstallPromptEvent;
  }
}

export default function InstallPwa({ variant, variantName, kind, className = '' }: Props) {
  const install = async () => {
    const target = kind === 'desktop' ? `/pos/${variant}` : `/app/${variant}`;
    const prompt = window.__pwaPrompt;
    if (prompt) {
      await prompt.prompt();
      try {
        await prompt.userChoice;
      } catch {
        // ignore
      }
      window.__pwaPrompt = undefined;
      return;
    }
    if (kind === 'desktop') {
      window.location.href = target;
    } else {
      window.location.href = target;
    }
  };

  return (
    <button type="button" onClick={install} className={`btn btn-outline w-full ${className}`}>
      <span className="material-symbols-outlined text-[18px]">{kind === 'desktop' ? 'download' : 'android'}</span>
      {kind === 'desktop' ? 'Desktop (PWA)' : 'Android (.APK)'}
      <span className="sr-only">{variantName}</span>
    </button>
  );
}
