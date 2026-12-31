import {
  Checkbox,
  Image,
  Link,
  Select,
  Style,
  TextArea,
  TextInput,
} from '@makeswift/runtime/controls';

import { runtime } from '~/lib/makeswift/runtime';

import { HERO_OFFER_TYPE } from '../section-types';

import { MSHomeHeroOffer } from './client';

runtime.registerComponent(MSHomeHeroOffer, {
  type: HERO_OFFER_TYPE,
  label: 'Home / Hero Offer',
  icon: 'layout',
  props: {
    className: Style(),
    // Every field is optional: empty = keep the page's default offer.
    kicker: TextInput({ label: 'Kicker (empty = default)' }),
    headline: TextArea({ label: 'Headline (one line per row; empty = default)' }),
    description: TextArea({ label: 'Description (empty = default)' }),
    imageSrc: Image({
      label: 'Photo (optional; WebP, 1000×700, under 200 KB; bake in any darkening the text needs)',
    }),
    imageAlt: TextInput({ label: 'Photo alt text' }),
    link: Link({ label: 'Link (empty = default)' }),
    showCta: Checkbox({ label: 'Show button', defaultValue: true }),
    ctaLabel: TextInput({ label: 'Button text (empty = default)' }),
    ctaColor: Select({
      label: 'Button color',
      options: [
        { value: 'white', label: 'White' },
        { value: 'red', label: 'Red' },
        { value: 'black', label: 'Black' },
      ],
    }),
    skipTeaser: Checkbox({
      label: 'Skip the scheduled teaser countdown (show the offer now)',
      defaultValue: false,
    }),
  },
});
