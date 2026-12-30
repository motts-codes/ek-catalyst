// Structured-data building blocks shared by the JSON-LD components in components/seo. One business
// node (OnlineStore, an Organization subtype) and one WebSite node carry stable ids that every
// other page's markup points back to, as the SEO team's December 2026 schema brief asks. Nothing
// here fetches; the components pass in the site's base URL.
import { type ShowroomClosure } from '~/lib/pages/showroom-closures';
import { type Hours, weeklyHours } from '~/lib/pages/showrooms';

import { absoluteUrl } from './canonical';

export const BUSINESS_NAME = 'Express Kitchens';
// The company's main line (the one the site prints everywhere) and its postal address: the
// Bristol showroom, 18 Main Street (Arun, 3 Dec 2026).
export const BUSINESS_PHONE = '+1-860-247-1000';
export const BUSINESS_ADDRESS = '18 Main Street, Bristol, CT 06010';
export const BUSINESS_LOGO_PATH = '/images/brand/ek-logo-nav.svg';
// Profiles the live site already names in its Organization markup.
export const BUSINESS_SAME_AS = [
  'https://www.facebook.com/ExpressKitchensCT/',
  'https://www.instagram.com/expresskitchensct/',
  'https://www.youtube.com/@expresskitchensct',
  'https://www.linkedin.com/company/expresskitchen',
  'https://www.pinterest.com/expresskitchenm/',
  'https://twitter.com/ExpKitchens',
];

export const organizationId = (base: string) => `${base}/#organization`;
export const websiteId = (base: string) => `${base}/#website`;
export const webPageId = (base: string, path: string) => `${absoluteUrl(base, path)}#webpage`;
export const breadcrumbId = (base: string, path: string) => `${absoluteUrl(base, path)}#breadcrumb`;

// "18 Main Street, Bristol, CT 06010" as a schema.org PostalAddress.
export function postalAddress(address: string) {
  const [street = '', locality = '', regionPostal = ''] = address.split(',').map((s) => s.trim());
  const [region = '', postalCode = ''] = regionPostal.split(/\s+/);

  return {
    '@type': 'PostalAddress' as const,
    streetAddress: street,
    addressLocality: locality,
    addressRegion: region,
    postalCode,
    addressCountry: 'US',
  };
}

export function organizationNode(base: string) {
  return {
    '@type': 'OnlineStore' as const,
    '@id': organizationId(base),
    name: BUSINESS_NAME,
    url: `${base}/`,
    logo: {
      '@type': 'ImageObject' as const,
      url: `${base}${BUSINESS_LOGO_PATH}`,
    },
    telephone: BUSINESS_PHONE,
    address: postalAddress(BUSINESS_ADDRESS),
    // "Two families have run this business across four generations since 1916" (About page).
    foundingDate: '1916',
    sameAs: BUSINESS_SAME_AS,
  };
}

// Offer.priceValidUntil, which Google recommends on every price: BigCommerce holds no end date
// for a price, so every Offer states one year from the day the page was rendered (the pages
// revalidate, so the date keeps moving). A past date would hide the price in results.
export function priceValidUntil(now = new Date()): string {
  const next = new Date(now);

  next.setUTCFullYear(next.getUTCFullYear() + 1);

  return next.toISOString().slice(0, 10);
}

export function websiteNode(base: string) {
  return {
    '@type': 'WebSite' as const,
    '@id': websiteId(base),
    name: BUSINESS_NAME,
    url: `${base}/`,
    publisher: { '@id': organizationId(base) },
    // Site search: /search?term=... (the header search). Google retired the sitelinks search box
    // in 2024, so this earns nothing there; it stays for other engines and for completeness.
    potentialAction: {
      '@type': 'SearchAction' as const,
      target: {
        '@type': 'EntryPoint' as const,
        urlTemplate: `${base}/search?term={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

// "9:00 AM" -> "09:00" (schema.org opens/closes take 24-hour clock times).
function clock(time: string): string | null {
  const match = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(time);

  if (!match) return null;

  const hour = (Number(match[1]) % 12) + ((match[3] ?? '').toUpperCase() === 'PM' ? 12 : 0);

  return `${String(hour).padStart(2, '0')}:${match[2]}`;
}

// The showroom hours table as OpeningHoursSpecification entries, one per weekday it opens; days
// with the same window are grouped so the markup reads like the printed table.
// Holidays and one-off closures as specialOpeningHoursSpecification entries: a validity range
// with no opens/closes means closed all day (schema.org's convention). Past closures are left
// out; a day in the list is harmless but noise.
export function specialOpeningHoursSpecification(closures: ShowroomClosure[], today: string) {
  return closures
    .filter((closure) => closure.to >= today)
    .map((closure) => ({
      '@type': 'OpeningHoursSpecification' as const,
      ...(closure.label !== '' ? { name: closure.label } : {}),
      validFrom: closure.from,
      validThrough: closure.to,
    }));
}

export function openingHoursSpecification(hours: Hours[]) {
  const groups = new Map<string, { opens: string; closes: string; days: string[] }>();

  weeklyHours(hours).forEach((row) => {
    if (row.closed) return;

    const [open = '', close = ''] = row.label.split(/\s[–-]\s/);
    const opens = clock(open);
    const closes = clock(close);

    if (!opens || !closes) return;

    const key = `${opens}-${closes}`;
    const group = groups.get(key) ?? { opens, closes, days: [] };

    group.days.push(row.day);
    groups.set(key, group);
  });

  return [...groups.values()].map((group) => ({
    '@type': 'OpeningHoursSpecification' as const,
    dayOfWeek: group.days,
    opens: group.opens,
    closes: group.closes,
  }));
}

// 444 seconds -> "PT7M24S".
export function isoDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!h && !m) ? `${s}S` : ''}`;
}

// JSON for a <script type="application/ld+json">: "<" is escaped so no value (a review, a
// description) can close the script tag early.
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
