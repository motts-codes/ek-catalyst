import Script from 'next/script';

// REVE Chat live-chat widget, on the same account as the Stencil store (snippet from EK,
// 13 Dec 2026; account 7473918, widget version 2). It loads once the page is idle so it never
// competes with hydration, and REVE's own Trusted Domains list (Settings > Security) decides
// where it renders: on a host that is not listed the script loads but draws nothing.
// REVECHAT_DISABLED=true turns it off (dev, screenshots, audits).
const ACCOUNT = '7473918';

const LOADER = `window.__revechat_account='${ACCOUNT}';window.__revechat_version=2;(function(d,w,s){var gcw=d.createElement(s);gcw.type='text/javascript';gcw.async=true;gcw.src='https://static.revechat.com/widget/scripts/new-livechat.js?'+Date.now();var sc=d.getElementsByTagName(s)[0];sc.parentNode.insertBefore(gcw,sc);})(document,window,'script');`;

export function ReveChat() {
  if (process.env.REVECHAT_DISABLED === 'true') return null;

  return (
    <Script id="revechat" strategy="lazyOnload">
      {LOADER}
    </Script>
  );
}
