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
  }, [slug, cleanupLegacyRootWorker]);

  return null;
}
