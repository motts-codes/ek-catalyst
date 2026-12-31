'use client';

import { createContext, type PropsWithChildren, useContext } from 'react';

import { type CategoryTile } from '@/vibes/soul/sections/category-carousel';
import { type SubcategoryTile } from '@/vibes/soul/sections/category-hero';
import { type HeroOffer, type HeroSlide } from '@/vibes/soul/sections/home-hero-split';
import { type ProgramHeroDefaults } from '~/lib/cabinets/program-hero-content';
import {
  type BrandTile,
  type CategoryPoint,
  type ChipGroup,
  type TileGroupLook,
} from '~/lib/category/category-content';

// Page-level defaults for a directly-editable Makeswift section. The page (server) supplies the
// content to show until marketing edits the component in the builder; the registered component
// (client) reads it here whenever its own fields are still empty. This is how the same "Home /
// Hero Slides" component can start with homeowner slides on `/` and trade slides on `/pro`.
export interface SectionDefaults {
  slides?: HeroSlide[];
  offers?: HeroOffer[];
  categories?: CategoryTile[];
  categoriesTitle?: string;
  /** Category row sits right under the hero (minimal top padding). */
  tightTop?: boolean;
  /** Category page header: hero copy from BigCommerce / category-content.ts, points, subcategories. */
  categoryHeader?: CategoryHeaderDefaults;
  /** The Assembled / RTA listing hero (lib/cabinets/program-hero-content.ts). */
  programHero?: ProgramHeroDefaults;
}

export interface CategoryHeaderDefaults {
  title: string;
  /** The page name above the headline; when `eyebrowIsHeading` it is the h1 and the title a <p>. */
  eyebrow?: string;
  eyebrowIsHeading?: boolean;
  description?: string;
  /** Subcategory page: the shorter, dark-grey hero. */
  compact: boolean;
  /** Top-level hero panel colour: brand red (default) or black. */
  tone?: 'black' | 'red';
  image?: { src: string; alt: string };
  imageLabel?: string;
  ctaLabel: string;
  points: CategoryPoint[];
  fine?: string;
  subTitle: string;
  subcategories: SubcategoryTile[];
  /** Further tile rows under the first (e.g. "Shop by finish"). */
  tileGroups?: Array<{ title: string; items: SubcategoryTile[]; look?: TileGroupLook }>;
  /** "Shop by brand" logo boxes. */
  brands?: BrandTile[];
  /** Chip rows after the tiles (widths, finishes). */
  chipGroups?: ChipGroup[];
}

const SectionDefaultsContext = createContext<SectionDefaults>({});

export const SectionDefaultsProvider = ({
  value,
  children,
}: PropsWithChildren<{ value: SectionDefaults }>) => (
  <SectionDefaultsContext.Provider value={value}>{children}</SectionDefaultsContext.Provider>
);

export const useSectionDefaults = () => useContext(SectionDefaultsContext);
