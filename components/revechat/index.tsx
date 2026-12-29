'use client';

import { useConsentManager } from '@c15t/nextjs/client';
import { useEffect } from 'react';

// REVE Chat live-chat widget, on the same account as the Stencil store (snippet from EK,
// 13 Dec 2026; account 7473918, widget version 2). Its script costs a ~300 ms main-thread task
// and ~1 MB of assets, so it is not loaded until the visitor shows a sign of life (a pointer
// move, a scroll, a key, a touch) or ten seconds pass, whichever comes first. For a person the
// launcher still appears within a second or two of arriving; a lab run that never interacts
// does not pay for it. REVE's own Trusted Domains list (Settings > Security) decides where it
// renders: on a host that is not listed the script loads but draws nothing.
// The widget sets its own cookies and loads third-party assets, so it waits for the visitor to
// accept functionality cookies (Accept All, or Functionality in the preferences); after Reject
// All nothing of REVE loads (QA BUG-065, 29 Dec 2026). The showroom pages' phone numbers and
// the contact forms stay as the way to reach EK without it.
// REVECHAT_DISABLED=true turns it off (dev, screenshots, audits).
const ACCOUNT = '7473918';
const IDLE_FALLBACK_MS = 10_000;
const SIGNS_OF_LIFE = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

function loadReveChat() {
  if (document.getElementById('revechat-loader')) return;

  // The loader reads these two globals.
  Object.assign(window, { __revechat_account: ACCOUNT, __revechat_version: 2 });

  const script = document.createElement('script');

  script.id = 'revechat-loader';
  script.async = true;
  script.src = `https://static.revechat.com/widget/scripts/new-livechat.js?${Date.now()}`;
  document.body.appendChild(script);
}

export function ReveChat() {
  const { consents, hasConsented } = useConsentManager();
  const allowed = hasConsented() && consents.functionality;

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_REVECHAT_DISABLED === 'true' || !allowed) return;

    let done = false;
    let timer = 0;
    const start = () => {
      if (done) return;

      done = true;
      SIGNS_OF_LIFE.forEach((type) => window.removeEventListener(type, start));
      window.clearTimeout(timer);
      loadReveChat();
    };

    timer = window.setTimeout(start, IDLE_FALLBACK_MS);

    SIGNS_OF_LIFE.forEach((type) =>
      window.addEventListener(type, start, { once: true, passive: true }),
    );

    return () => {
      SIGNS_OF_LIFE.forEach((type) => window.removeEventListener(type, start));
      window.clearTimeout(timer);
    };
  }, [allowed]);

  return null;
}
