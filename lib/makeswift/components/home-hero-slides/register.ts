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

// Button colors — chosen per slide to suit whatever photo marketing sets. No defaults on any
// field: an untouched control must keep the current slide's value.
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
      label: 'Slides (items 1–3 edit the current slides in order; add more for new slides)',
      type: Group({
        label: 'Slide',
        props: {
          hidden: Checkbox({ label: 'Hide this slide' }),
          title: TextArea({ label: 'Headline (one line per row; empty = keep current)' }),
          imageSrc: Image({
            label: 'Desktop photo (WebP, 1600×600, under 300 KB; empty = keep current)',
          }),
          imagePath: TextInput({
            label: 'Or an existing site photo (path, e.g. /images/home/hero/designed-free.webp)',
          }),
          mobileImageSrc: Image({
            label: 'Phone photo (optional; WebP, 1200×800, under 200 KB)',
          }),
          mobileImagePath: TextInput({
            label:
              'Or an existing site phone photo (path, e.g. /images/home/hero/designed-free-mobile.webp)',
          }),
          imageAlt: TextInput({ label: 'Photo alt text (empty = keep current)' }),
          link: Link({ label: 'Link (empty = keep current)' }),
          showCta: Checkbox({ label: 'Show button' }),
          ctaLabel: TextInput({ label: 'Button text (empty = keep current)' }),
          ctaColor: Select({ label: 'Button color', options: CTA_COLOR_OPTIONS }),
          textPosition: Select({
            label: 'Text position',
            options: [
              { label: 'Bottom (headline left, button right)', value: 'bottom' },
              { label: 'Top (headline and button top-left)', value: 'top' },
            ],
          }),
          imagePosition: Select({
            label: 'Photo anchor (when cropped)',
            options: [
              { label: 'Centre', value: 'center' },
              { label: 'Left', value: 'left' },
              { label: 'Right', value: 'right' },
            ],
          }),
        },
      }),
      getItemLabel(slide) {
        if (slide?.hidden) return 'Hidden slide';

        return slide?.title?.split('\n')[0] || 'Slide (current)';
      },
    }),
    slideInterval: Number({ label: 'Photo rotation', defaultValue: 8, suffix: 's' }),
  },
});
