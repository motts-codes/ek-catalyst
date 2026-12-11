import { type Breadcrumb, Breadcrumbs } from '@/vibes/soul/sections/breadcrumbs';
import { ClosingBand } from '@/vibes/soul/sections/closing-band';
import { BreadcrumbSchema } from '~/components/seo/breadcrumb-schema';
import {
  DEFAULT_CATEGORY_CONTENT,
  getCategoryContent,
  heroImageFor,
  tileImageFor,
} from '~/lib/category/category-content';
import { FREE_DESIGN_HREF } from '~/lib/home/home-content';
import { type CategoryHeaderDefaults } from '~/lib/makeswift/components/section-defaults';
import { navImageFor } from '~/lib/navigation/menu-config';

interface CategoryImage {
  url: string;
  altText: string;
}

interface Props {
  category: {
    name: string;
    path: string;
    description: string;
    defaultImage: CategoryImage | null;
    /** The keyword heading from the `seo.h1` metafield; the name stands in without it. */
    h1?: string;
  };
  subcategories?: Array<{ name: string; path: string; image: CategoryImage | null }>;
  /** The page's SEO copy (seo.content); its first paragraph stands in when there is no description. */
  seoIntro?: string;
}

const toImage = (image: CategoryImage | null, fallbackAlt: string) =>
  image ? { src: image.url, alt: image.altText || fallbackAlt } : undefined;

// The BigCommerce description is HTML; the hero wants one plain paragraph.
const toPlainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const firstSentence = (text?: string) => {
  if (!text) return undefined;

  const match = /^(.+?[.!?])(\s|$)/.exec(text);

  return match?.[1] ?? text;
};

// Defaults for the editable category header (Makeswift "Category / Header"): name, description
// and image from BigCommerce, overridable per category in lib/category/category-content.ts.
export function getCategoryHeaderDefaults({
  category,
  subcategories = [],
  seoIntro,
}: Props): CategoryHeaderDefaults {
  const content = getCategoryContent(category.path);
  // A subcategory ("/countertops/granite/") gets the compact hero with just the first sentence,
  // unless its entry asks for the full hero (a major landing page like Replacement Windows).
  const compact = category.path.split('/').filter(Boolean).length > 1 && content.hero !== 'full';
  // Authored line first; otherwise the first sentence of the BigCommerce description or SEO copy.
  const description = content.lede ?? firstSentence(toPlainText(category.description) || seoIntro);

  // The page name (seo.h1, else the BigCommerce name) is always the h1. With an authored tagline
  // the name sits in the eyebrow pill as the h1 and the tagline is the big line underneath.
  const name = category.h1 ?? category.name;
  const tagline = content.heading;

  return {
    title: tagline ?? name,
    eyebrow: tagline ? name : undefined,
    eyebrowIsHeading: Boolean(tagline),
    description,
    compact,
    tone: content.heroTone ?? 'red',
    // BigCommerce's category image first, else the supplied hero photo for this path.
    image: toImage(category.defaultImage, category.name) ?? heroImageFor(category.path),
    imageLabel: content.imageLabel,
    ctaLabel: `Shop all ${category.name.toLowerCase()}`,
    points: content.points ?? DEFAULT_CATEGORY_CONTENT.points,
    fine: 'fine' in content ? content.fine : DEFAULT_CATEGORY_CONTENT.fine,
    subTitle: content.subTitle ?? DEFAULT_CATEGORY_CONTENT.subTitle,
    subcategories: content.subcategories
      ? content.subcategories.map((tile) => ({
          name: tile.name,
          href: findChild(subcategories, tile.name)?.path ?? tile.fallbackHref,
          image: tile.image,
          color: tile.color,
        }))
      : subcategories.map((child) => ({
          name: child.name,
          href: child.path,
          // BigCommerce image first, else the tile photo supplied for this path, else the
          // mega-menu tile with the same name.
          image:
            toImage(child.image, child.name) ?? tileImageFor(child.path) ?? navImageFor(child.name),
        })),
    brands: content.brands,
    chipGroups: content.chipGroups,
    tileGroups: content.tileGroups?.map((group) => ({
      title: group.title,
      look: group.look,
      items: group.items.map((tile) => ({
        name: tile.name,
        href: findChild(subcategories, tile.name)?.path ?? tile.fallbackHref,
        image: tile.image,
        color: tile.color,
      })),
    })),
  };
}

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/[^a-z0-9]+/g, '');

// The BigCommerce child category whose name matches an overridden tile ("Fridges & Freezers").
// A plural or an extra word is forgiven ("Double Bowls" for "Double Bowl", "Workstation Sinks" for
// "Workstation", "Apron-Farmhouse" for "Farmhouse") so the tile picks the category up however it
// was named in the control panel.
function findChild(children: NonNullable<Props['subcategories']>, name: string) {
  const wanted = slug(name);

  return (
    children.find((child) => slug(child.name) === wanted) ??
    children.find((child) => {
      const actual = slug(child.name);

      return actual.includes(wanted) || wanted.includes(actual);
    })
  );
}

// Breadcrumb above the header. Small and grey like the PDP's, but at a grey/size that passes AA.
export function CategoryBreadcrumbs({
  breadcrumbs,
  linkCurrent = false,
}: {
  breadcrumbs: Breadcrumb[];
  /** Page 2 onwards: the category's own crumb links back to page 1. */
  linkCurrent?: boolean;
}) {
  if (breadcrumbs.length < 2) return null;

  return (
    <div className="bg-white @container">
      <BreadcrumbSchema breadcrumbs={breadcrumbs} />
      <div className="mx-auto max-w-screen-2xl px-6 pt-[15px] @xl:px-9 @4xl:px-14">
        <Breadcrumbs
          breadcrumbs={breadcrumbs}
          className="[&_a]:!text-contrast-500 [&_ol]:!text-[11px] [&_span]:!text-contrast-500 [&_svg]:!text-contrast-400"
          linkCurrent={linkCurrent}
        />
      </div>
    </div>
  );
}

// Last band on a cabinet collection page: the exit for people who still want a human.
export function CollectionConsult({ name, show }: { name: string; show: boolean }) {
  if (!show) return null;

  return (
    <ClosingBand
      description={`A designer lays out your room in ${name}, prices it both ways, and tells you honestly if another collection suits it better.`}
      primary={{ label: 'Book a design consult', href: FREE_DESIGN_HREF }}
      title={`Not sure ${name} is the one?`}
    />
  );
}
