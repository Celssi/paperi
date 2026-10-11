'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

function subscribeToStandaloneMode(callback: () => void) {
  const mediaQuery = window.matchMedia('(display-mode: standalone)');
  mediaQuery.addEventListener('change', callback);
  return () => mediaQuery.removeEventListener('change', callback);
}

function getIsInstalledSnapshot() {
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const isInWebAppiOS =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;
  return isStandalone || isInWebAppiOS;
}

function getIsInstalledServerSnapshot() {
  return false;
}

export function usePWA() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const isInstalled = useSyncExternalStore(
    subscribeToStandaloneMode,
    getIsInstalledSnapshot,
    getIsInstalledServerSnapshot
  );

  useEffect(() => {
    let cancelled = false;
    let registration: ServiceWorkerRegistration | null = null;
    let installingWorker: ServiceWorker | null = null;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(nextRegistration => {
          if (cancelled) return;
          registration = nextRegistration;
          if (process.env.NODE_ENV === 'development') {
            console.log('SW registered: ', nextRegistration);
          }
          nextRegistration.onupdatefound = () => {
            const newWorker = nextRegistration.installing;
            if (!newWorker) return;
            installingWorker = newWorker;
            newWorker.onstatechange = () => {
              if (
                newWorker.state === 'installed' &&
                navigator.serviceWorker.controller
              ) {
                if (
                  confirm(
                    'Uusi versio on saatavilla! Haluatko päivittää sivun?'
                  )
                ) {
                  newWorker.postMessage({ type: 'SKIP_WAITING' });
                  window.location.reload();
                }
              }
            };
          };
        })
        .catch(registrationError => {
          if (process.env.NODE_ENV === 'development') {
            console.log('SW registration failed: ', registrationError);
          }
        });
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstallable(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      cancelled = true;
      if (registration) registration.onupdatefound = null;
      if (installingWorker) installingWorker.onstatechange = null;
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const installPWA = async () => {
    if (!deferredPrompt) return;

    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;

      setDeferredPrompt(null);
      setIsInstallable(false);
    } catch (error) {
      console.error('Error during PWA installation:', error);
    }
  };

  return {
    isInstallable,
    isInstalled,
    installPWA,
  };
}
