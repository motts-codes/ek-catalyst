import { getTranslations } from 'next-intl/server';
import { z } from 'zod';

import { FormErrorTranslationMap } from '@/vibes/soul/form/dynamic-form/schema';
import { ExistingResultType } from '~/client/util';

export const reviewFormErrorTranslations = (
  t: ExistingResultType<typeof getTranslations<'Product.Reviews.Form'>>,
): FormErrorTranslationMap => ({
  // too_small covers whitespace-only input: the schema trims before checking min(1).
  title: {
    invalid_type: t('FieldErrors.titleRequired'),
    too_small: t('FieldErrors.titleRequired'),
  },
  author: {
    invalid_type: t('FieldErrors.authorRequired'),
    too_small: t('FieldErrors.authorRequired'),
  },
  email: {
    invalid_type: t('FieldErrors.emailRequired'),
    invalid_string: t('FieldErrors.emailInvalid'),
  },
  text: {
    invalid_type: t('FieldErrors.textRequired'),
    too_small: t('FieldErrors.textRequired'),
  },
  rating: {
    invalid_type: t('FieldErrors.ratingRequired'),
    too_small: t('FieldErrors.ratingTooSmall'),
    too_big: t('FieldErrors.ratingTooLarge'),
  },
});

export const schema = z.object({
  productEntityId: z.number(),
  // Trimmed first so a value of only spaces is rejected (and never stored) on client and server.
  title: z.string().trim().min(1),
  author: z.string().trim().min(1),
  email: z.string().trim().email(),
  text: z.string().trim().min(1),
  rating: z.number().min(1).max(5),
});
