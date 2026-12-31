import {
  Checkbox,
  Group,
  Image,
  Link,
  List,
  Number,
  Select,
  Style,
  TextArea,
  TextInput,
} from '@makeswift/runtime/controls';

import { runtime } from '~/lib/makeswift/runtime';

import { HERO_SLIDES_TYPE } from '../section-types';

import { MSHomeHeroSlides } from './client';

// Button colors — chosen per slide to suit whatever photo marketing sets.
const CTA_COLOR_OPTIONS = [
  { value: 'red', label: 'Red' },
  { value: 'black', label: 'Black' },
  { value: 'white', label: 'White' },
] as const;

runtime.registerComponent(MSHomeHeroSlides, {
  type: HERO_SLIDES_TYPE,
  label: 'Home / Hero Slides',
  icon: 'carousel',
  props: {
    className: Style(),
    slides: List({
      label: 'Photo slides',
      type: Group({
        label: 'Slide',
        props: {
          title: TextArea({
            label: 'Headline (one line per row)',
            defaultValue: 'Your whole kitchen.\nMade in Connecticut.',
          }),
          imageSrc: Image({ label: 'Photo' }),
          mobileImageSrc: Image({ label: 'Phone photo (optional, about 1200×800)' }),
          imageAlt: TextInput({ label: 'Photo alt text', defaultValue: 'Kitchen' }),
          link: Link({ label: 'Link' }),
          showCta: Checkbox({ label: 'Show button', defaultValue: true }),
          ctaLabel: TextInput({ label: 'Button text', defaultValue: 'Shop now' }),
          ctaColor: Select({
            label: 'Button color',
            options: CTA_COLOR_OPTIONS,
            defaultValue: 'red',
          }),
          textPosition: Select({
            label: 'Text position',
            options: [
              { label: 'Bottom (headline left, button right)', value: 'bottom' },
              { label: 'Top (headline and button top-left)', value: 'top' },
            ],
            defaultValue: 'bottom',
          }),
          imagePosition: Select({
            label: 'Photo anchor (when cropped)',
            options: [
              { label: 'Centre', value: 'center' },
              { label: 'Left', value: 'left' },
              { label: 'Right', value: 'right' },
            ],
            defaultValue: 'center',
          }),
        },
      }),
      getItemLabel(slide) {
        return slide?.title.split('\n')[0] || 'Slide';
      },
    }),
    slideInterval: Number({ label: 'Photo rotation', defaultValue: 8, suffix: 's' }),
  },
});
