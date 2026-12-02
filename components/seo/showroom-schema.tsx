import 'server-only';

import { type Showroom, showroomHref } from '~/lib/pages/showrooms';
import { absoluteUrl, getSiteBaseUrl } from '~/lib/seo/canonical';
import {
  BUSINESS_NAME,
  openingHoursSpecification,
  organizationId,
  postalAddress,
  webPageId,
} from '~/lib/seo/schema';

import { JsonLd } from './json-ld';

// Digits only, as a dialable +1 number: "(860) 866-4901" -> "+1-860-866-4901".
const dialable = (phone: string) => {
  const digits = phone.replace(/\D/g, '');

  return `+1-${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
};

export const showroomId = (base: string, slug: string) =>
  `${absoluteUrl(base, showroomHref(slug))}#location`;

// One LocalBusiness record per showroom (HomeAndConstructionBusiness, the subtype the live site
// uses): verified address, phone, hours and map position, linked to the main business. No rating:
// a business's own aggregate rating is ineligible for local review stars.
export async function ShowroomSchema({ showroom }: { showroom: Showroom }) {
  const base = await getSiteBaseUrl();
  const path = showroomHref(showroom.slug);

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'HomeAndConstructionBusiness',
        '@id': showroomId(base, showroom.slug),
        name: `${BUSINESS_NAME} ${showroom.name}`,
        url: absoluteUrl(base, path),
        image: `${base}${showroom.image.src}`,
        telephone: dialable(showroom.phone),
        address: postalAddress(showroom.address),
        geo: {
          '@type': 'GeoCoordinates',
          latitude: showroom.coords.lat,
          longitude: showroom.coords.lng,
        },
        openingHoursSpecification: openingHoursSpecification(showroom.hours),
        parentOrganization: { '@id': organizationId(base) },
        mainEntityOfPage: { '@id': webPageId(base, path) },
      }}
    />
  );
}
