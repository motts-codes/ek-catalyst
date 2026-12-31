import {
  Checkbox,
  Group,
  Image,
  List,
  Select,
  Style,
  TextArea,
  TextInput,
} from '@makeswift/runtime/controls';

import { runtime } from '~/lib/makeswift/runtime';

import { CATEGORY_HERO_TYPE, CATEGORY_POINTS_TYPE, CATEGORY_TILES_TYPE } from '../section-types';

import { MSCategoryHero } from './hero';
import { MSCategoryPoints } from './points';
import { MSCategoryTiles } from './tiles';

// Every icon the points row can draw (CategoryPointIcon in lib/category/category-content.ts).
const ICON_OPTIONS = [
  { value: 'stock', label: 'In stock (box)' },
  { value: 'truck', label: 'Shipping (truck)' },
  { value: 'returns', label: 'Returns (arrow)' },
  { value: 'pickup', label: 'Pickup (pin)' },
  { value: 'clock', label: 'Time (clock)' },
  { value: 'price', label: 'Price (dollar)' },
  { value: 'tag', label: 'Offer (tag)' },
  { value: 'gift', label: 'Gift (box with bow)' },
  { value: 'phone', label: 'Call (phone)' },
  { value: 'zap', label: 'Fast (lightning)' },
] as const;

// The category page header is three components so each part is edited on its own: the red hero,
// the icon points row, and the "Shop by" tiles. Every field is optional: empty = keep the
// BigCommerce value / the page default.
runtime.registerComponent(MSCategoryHero, {
  type: CATEGORY_HERO_TYPE,
  label: 'Category / Hero',
  icon: 'layout',
  props: {
    className: Style(),
    eyebrow: TextInput({
      label:
        'Kicker (the pill above the headline; it is the h1 on pages with a tagline; empty = keep)',
    }),
    title: TextInput({ label: 'Headline (empty = category name)' }),
    description: TextArea({ label: 'Paragraph (empty = category description)' }),
    imageSrc: Image({
      label: 'Photo (WebP, 1600px wide, under 300 KB; empty = category image)',
    }),
    imageAlt: TextInput({ label: 'Photo alt text' }),
  },
});

runtime.registerComponent(MSCategoryPoints, {
  type: CATEGORY_POINTS_TYPE,
  label: 'Category / Points',
  icon: 'layout',
  props: {
    className: Style(),
    show: Checkbox({ label: 'Show points row', defaultValue: true }),
    points: List({
      label: 'Points (empty = page default)',
      type: Group({
        label: 'Point',
        props: {
          icon: Select({ label: 'Icon', options: ICON_OPTIONS, defaultValue: 'stock' }),
          label: TextInput({ label: 'Text', defaultValue: 'In stock' }),
        },
      }),
      getItemLabel(point) {
        return point?.label || 'Point';
      },
    }),
    fine: TextInput({ label: 'Small print (right of the points)' }),
  },
});

runtime.registerComponent(MSCategoryTiles, {
  type: CATEGORY_TILES_TYPE,
  label: 'Category / Shop by',
  icon: 'layout',
  props: {
    className: Style(),
    show: Checkbox({ label: 'Show "Shop by" rows', defaultValue: true }),
    subTitle: TextInput({ label: 'Tiles heading (empty = "Shop by type")' }),
  },
});
