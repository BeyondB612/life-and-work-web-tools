'use client';

import { useEffect } from 'react';

interface ToolServiceWorkerProps {
  slug: string;
  cleanupLegacyRootWorker?: boolean;
}

export function ToolServiceWorker({
  slug,
  cleanupLegacyRootWorker = false,
}: ToolServiceWorkerProps) {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const scope = `/${slug}/`;
    const scriptUrl = `/${slug}/sw.js`;
    const expectedScope = `${window.location.origin}${scope}`;

    if (process.env.NODE_ENV !== 'production') {
      void navigator.serviceWorker
        .getRegistrations()
        .then(async (registrations) => {
          await Promise.all(
            registrations.map((registration) => {
              const worker = registration.active ?? registration.waiting ?? registration.installing;
              const isToolScope = registration.scope === expectedScope;
              const isLegacyRoot =
                cleanupLegacyRootWorker &&
                registration.scope === `${window.location.origin}/` &&
                worker?.scriptURL === `${window.location.origin}/sw.js`;
              if (isToolScope || isLegacyRoot) {
                return registration.unregister();
              }
              return undefined;
            })
          );
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(
              keys
                .filter((key) => key.startsWith(`${slug}-shell-`))
                .map((key) => caches.delete(key))
            );
          }
        })
        .catch(() => {});
      return;
    }

    const registerWorker = () => {
      void navigator.serviceWorker
        .register(scriptUrl, { scope })
        .then(async () => {
          if (!cleanupLegacyRootWorker) return;
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(
            registrations.map((registration) => {
              const worker = registration.active ?? registration.waiting ?? registration.installing;
              if (
                registration.scope === `${window.location.origin}/` &&
                worker?.scriptURL === `${window.location.origin}/sw.js`
              ) {
                return registration.unregister();
              }
              return undefined;
            })
          );
        })
        .catch(() => {});
    };

    if (document.readyState === 'complete') {
      registerWorker();
      return;
    }

    window.addEventListener('load', registerWorker, { once: true });
    return () => {
      window.removeEventListener('load', registerWorker);
    };
  }, [slug, cleanupLegacyRootWorker]);

  return null;
}
