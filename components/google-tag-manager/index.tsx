'use client';

import { useConsentManager } from '@c15t/nextjs/client';
import { useEffect } from 'react';

// EK's Google Tag Manager container (GTM-T8R65F4): the two Google Ads accounts, a second GA4
// property and Microsoft Clarity live in it. Loaded only (a) where NEXT_PUBLIC_GTM_ID is set
// (the preview environment first, 19 Dec 2026), (b) after the visitor has accepted measurement
// or marketing cookies, and (c) after the page has finished loading and the browser is idle, so
// the container and Clarity's recorder never compete with the page's own work. The GA4 property
// our storefront code already reports to (G-VCNNDSCC5H) must stay paused inside the container,
// or page views are counted twice. Consent-mode defaults are on the data layer already (set by
// the Google Analytics provider), so the Ads tags inside the container follow the same choice.
const DATA_LAYER = 'dataLayer';

function loadContainer(id: string) {
  if (document.getElementById('gtm-loader')) return;

  // The data layer already exists: the Google Analytics provider creates it on mount, and the
  // container is only loaded after consent, long after that.
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const script = document.createElement('script');

  script.id = 'gtm-loader';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}&l=${DATA_LAYER}`;
  document.head.appendChild(script);
}

// Runs `fn` once the window has loaded and the main thread is idle (or after 3 s, whichever
// comes first), so third-party scripts never delay the page's own paint and interactivity.
function afterPageLoad(fn: () => void): () => void {
  let timer = 0;
  let idle = 0;
  const whenIdle = () => {
    if (typeof window.requestIdleCallback === 'function') {
      idle = window.requestIdleCallback(fn, { timeout: 3000 });
    } else {
      timer = window.setTimeout(fn, 1500);
    }
  };

  if (document.readyState === 'complete') {
    whenIdle();
  } else {
    window.addEventListener('load', whenIdle, { once: true });
  }

  return () => {
    window.removeEventListener('load', whenIdle);
    window.clearTimeout(timer);

    if (idle && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle);
  };
}

export function GoogleTagManager({ containerId }: { containerId?: string }) {
  const { consents, hasConsented } = useConsentManager();
  const allowed = hasConsented() && (consents.measurement || consents.marketing);

  useEffect(() => {
    if (!containerId || !allowed) return undefined;

    return afterPageLoad(() => loadContainer(containerId));
  }, [containerId, allowed]);

  return null;
}
