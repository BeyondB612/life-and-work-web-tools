'use client';

import { useEffect } from 'react';

export function FileTransferServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    void navigator.serviceWorker.register('/temp-file-transfer/sw.js', { scope: '/temp-file-transfer/' }).then(async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => {
        const worker = registration.active ?? registration.waiting ?? registration.installing;
        if (registration.scope === `${window.location.origin}/` &&
            worker?.scriptURL === `${window.location.origin}/sw.js`) {
          return registration.unregister();
        }
      }));
    }).catch(() => {});
  }, []);

  return null;
}
