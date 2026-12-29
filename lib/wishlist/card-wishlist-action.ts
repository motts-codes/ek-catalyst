'use server';

import { BigCommerceGQLError } from '@bigcommerce/catalyst-client';
import { revalidateTag } from 'next/cache';
import { getLocale, getTranslations } from 'next-intl/server';
import { z } from 'zod';

import {
  CreateWishlistMutation,
  DeleteWishlistItemsMutation,
} from '~/app/[locale]/(default)/account/wishlists/_actions/mutation';
import { getSessionCustomerAccessToken } from '~/auth';
import { buildConfig } from '~/build-config/reader';
import { client } from '~/client';
import { graphql } from '~/client/graphql';
import { TAGS } from '~/client/tags';
import { redirect } from '~/i18n/routing';
import { serverToast } from '~/lib/server-toast';

// The product-card heart. Signed in, the heart's picker posts a `menuItem` (add to / remove from
// one of the customer's lists) or a `wishlistName` (a new list with this product on it). Signed
// out, the plain form posts intent/wishlistId/itemId and the visitor is sent to sign in and back
// to the same listing. No variant is recorded: the card has no chosen options.
const AddCardWishlistItemMutation = graphql(`
  mutation AddCardWishlistItemMutation($wishlistId: Int!, $productId: Int!) {
    wishlist {
      addWishlistItems(input: { entityId: $wishlistId, items: [{ productEntityId: $productId }] }) {
        result {
          entityId
        }
      }
    }
  }
`);

const schema = z.object({
  productId: z.coerce.number().int().positive(),
  redirectTo: z.string(),
  intent: z.enum(['add', 'remove']).optional(),
  wishlistId: z.coerce.number().int().nonnegative().optional(),
  itemId: z.coerce.number().int().positive().optional(),
  menuItem: z.string().optional(),
  wishlistName: z.string().optional(),
});

const menuItemSchema = z.object({
  action: z.enum(['add', 'remove']),
  wishlistId: z.number().int().nonnegative(),
  itemId: z.number().int().positive().optional(),
});

type Intent =
  | { kind: 'create'; name: string }
  | { kind: 'add'; wishlistId: number }
  | { kind: 'remove'; wishlistId: number; itemId: number };

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function intentFromMenuItem(menuItem: string): Intent | null {
  const parsed = menuItemSchema.safeParse(parseJson(menuItem));

  if (!parsed.success) return null;

  const { action, wishlistId, itemId } = parsed.data;

  if (action === 'add') return { kind: 'add', wishlistId };

  return itemId == null ? null : { kind: 'remove', wishlistId, itemId };
}

function resolveIntent(data: z.infer<typeof schema>): Intent | null | 'empty-name' {
  if (data.wishlistName != null) {
    const name = data.wishlistName.trim();

    return name ? { kind: 'create', name } : 'empty-name';
  }

  if (data.menuItem != null) return intentFromMenuItem(data.menuItem);

  if (data.intent === 'remove') {
    return data.wishlistId != null && data.itemId != null
      ? { kind: 'remove', wishlistId: data.wishlistId, itemId: data.itemId }
      : null;
  }

  if (data.intent === 'add') return { kind: 'add', wishlistId: data.wishlistId ?? 0 };

  return null;
}

function loginHref(redirectTo: string) {
  const url = new URL(redirectTo, buildConfig.get('urls').vanityUrl);
  const params = new URLSearchParams({ redirectTo: url.pathname + url.search });

  return `/login?${params.toString()}`;
}

async function runIntent(
  intent: Intent,
  productId: number,
  customerAccessToken: string,
  t: Awaited<ReturnType<typeof getTranslations<'Wishlist'>>>,
): Promise<void> {
  const fetchOptions = { cache: 'no-store' } as const;

  if (intent.kind === 'remove') {
    await client.fetch({
      document: DeleteWishlistItemsMutation,
      variables: { wishlistId: intent.wishlistId, itemIds: [intent.itemId] },
      customerAccessToken,
      fetchOptions,
    });
    await serverToast.success(t('Button.removeSuccessMessage'));

    return;
  }

  if (intent.kind === 'create' || intent.wishlistId === 0) {
    await client.fetch({
      document: CreateWishlistMutation,
      variables: {
        input: {
          name: intent.kind === 'create' ? intent.name : t('Button.defaultWishlistName'),
          isPublic: false,
          items: [{ productEntityId: productId }],
        },
      },
      customerAccessToken,
      fetchOptions,
    });
  } else {
    await client.fetch({
      document: AddCardWishlistItemMutation,
      variables: { wishlistId: intent.wishlistId, productId },
      customerAccessToken,
      fetchOptions,
    });
  }

  await serverToast.success(t('Button.addSuccessMessage'));
}

export async function cardWishlistAction(formData: FormData): Promise<void> {
  const locale = await getLocale();
  const t = await getTranslations('Wishlist');
  const parsed = schema.safeParse(Object.fromEntries(formData));
  const intent = parsed.success ? resolveIntent(parsed.data) : null;

  if (intent === 'empty-name') {
    await serverToast.error(t('Errors.nameRequired'));

    return;
  }

  if (!parsed.success || intent == null) {
    await serverToast.error(t('Errors.unexpected'));

    return;
  }

  const { productId, redirectTo } = parsed.data;
  const customerAccessToken = await getSessionCustomerAccessToken();

  if (!customerAccessToken) {
    redirect({ href: loginHref(redirectTo), locale });

    return;
  }

  try {
    await runIntent(intent, productId, customerAccessToken, t);
    revalidateTag(TAGS.customer, { expire: 0 });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    if (error instanceof BigCommerceGQLError && error.message.includes('Please sign in')) {
      redirect({ href: loginHref(redirectTo), locale });

      return;
    }

    await serverToast.error(t('Errors.unexpected'));
  }
}
