import {
  Checkbox,
  Group,
  Image,
  Link,
  List,
  Select,
  Style,
  TextArea,
  TextInput,
} from '@makeswift/runtime/controls';

import { runtime } from '~/lib/makeswift/runtime';

import { PROGRAM_HERO_TYPE } from '../section-types';

import { MSProgramHero } from './client';

// Every icon the promises row can draw (HeroPromiseIcon in vibes/soul/sections/category-hero).
const ICON_OPTIONS = [
  { value: 'clock', label: 'Time (clock)' },
  { value: 'price', label: 'Price (dollar)' },
  { value: 'thumbs', label: 'Thumbs up' },
  { value: 'plywood', label: 'Plywood (layers)' },
  { value: 'shield-house', label: 'Certified (shield house)' },
  { value: 'shield', label: 'Guarantee (shield check)' },
  { value: 'wrench', label: 'Assemble (wrench)' },
  { value: 'hammer', label: 'DIY (hammer)' },
  { value: 'stock', label: 'In stock (box)' },
  { value: 'truck', label: 'Shipping (truck)' },
  { value: 'returns', label: 'Returns (arrow)' },
  { value: 'pickup', label: 'Pickup (pin)' },
  { value: 'tag', label: 'Offer (tag)' },
  { value: 'gift', label: 'Gift (box with bow)' },
  { value: 'phone', label: 'Call (phone)' },
  { value: 'zap', label: 'Fast (lightning)' },
  { value: 'design', label: 'Design (pencil ruler)' },
  { value: 'door', label: 'Door' },
  { value: 'walk', label: 'Walk in (footprints)' },
  { value: 'store', label: 'Showroom (store)' },
] as const;

runtime.registerComponent(MSProgramHero, {
  type: PROGRAM_HERO_TYPE,
  label: 'Cabinets / Program Hero',
  icon: 'layout',
  props: {
    className: Style(),
    // Every field is optional: empty = keep the page's current value.
    kicker: TextInput({
      label: 'Kicker (the pill above the headline; it is the h1; empty = keep)',
    }),
    title: TextInput({ label: 'Headline (empty = keep)' }),
    description: TextArea({ label: 'Paragraph (empty = keep)' }),
    imageSrc: Image({ label: 'Photo (WebP, 1600px wide, under 300 KB; empty = keep)' }),
    imageAlt: TextInput({ label: 'Photo alt text' }),
    promises: List({
      label: 'Promises (empty = keep the current five)',
      type: Group({
        label: 'Promise',
        props: {
          icon: Select({ label: 'Icon', options: ICON_OPTIONS, defaultValue: 'clock' }),
          label: TextInput({ label: 'Text', defaultValue: 'Save Time' }),
        },
      }),
      getItemLabel(promise) {
        return promise?.label || 'Promise';
      },
    }),
    actionLabel: TextInput({ label: 'Link after the promises (empty = keep)' }),
    actionLink: Link({ label: 'Link target (empty = keep)' }),
    showGuide: Checkbox({ label: 'Show the "New to …?" chip on the photo', defaultValue: true }),
    guideRest: TextInput({ label: 'Chip text (empty = keep)' }),
    guideHover: TextInput({ label: 'Chip text on hover (empty = keep)' }),
    guideLink: Link({ label: 'Chip link (empty = keep)' }),
  },
});
