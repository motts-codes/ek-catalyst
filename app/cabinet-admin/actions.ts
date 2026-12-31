'use server';

import { revalidatePath, updateTag } from 'next/cache';

import {
  adminSignIn,
  adminSignOut,
  getAdminEmail,
  isAdminAuthenticated,
} from '~/lib/cabinet-admin/admin-auth';
import {
  type CabinetAttributes,
  writeCabinetAttributes,
} from '~/lib/cabinet-admin/attributes-shape';
import { type CategorySeo, writeCategorySeo } from '~/lib/cabinet-admin/category-seo-shape';
import { writeShowroomClosures } from '~/lib/cabinet-admin/closures-shape';
import {
  type CollectionMetafields,
  type ProgramFaq,
  writeCollectionMetafields,
  writeProgramFaq,
} from '~/lib/cabinet-admin/collection-shape';
import { writeEstimatorStatus } from '~/lib/cabinet-admin/estimator-status-shape';
import { writeGalleryConfig } from '~/lib/cabinet-admin/gallery-shape';
import { type CabinetOffer, writeCabinetOffers } from '~/lib/cabinet-admin/offers-shape';
import { type ProductContent, writeProductContent } from '~/lib/cabinet-admin/product-shape';
import { ESTIMATOR_PRICES_TAG } from '~/lib/estimator/live-prices';
import type { GalleryConfig } from '~/lib/inspiration/kitchen-gallery-config';
import { type ShowroomClosure } from '~/lib/pages/showroom-closures';
import { SHOWROOM_CLOSURES_TAG } from '~/lib/pages/showroom-closures-data';

export interface ActionResult {
  ok: boolean;
  error?: string;
}

/** Start Google sign-in (redirects to Google). Allowlist is enforced in the signIn callback. */
export async function googleSignInAction(): Promise<void> {
  await adminSignIn('google', { redirectTo: '/cabinet-admin' });
}

/** Start Microsoft 365 sign-in (redirects to Entra ID). Same allowlist applies. */
export async function microsoftSignInAction(): Promise<void> {
  await adminSignIn('microsoft-entra-id', { redirectTo: '/cabinet-admin' });
}

export async function signOutAction(): Promise<void> {
  await adminSignOut({ redirectTo: '/cabinet-admin' });
}

/**
 * Save a collection's metafields. Re-checks auth server-side (never trust the client). The admin's
 * email is captured here so the change log can attribute the edit once logging is added.
 */
export async function saveCollectionAction(
  categoryId: number,
  data: CollectionMetafields,
): Promise<ActionResult> {
  const adminEmail = await getAdminEmail();

  if (!adminEmail || !(await isAdminAuthenticated())) {
    return { ok: false, error: 'Not authenticated.' };
  }

  try {
    // TODO(change-log): record { adminEmail, ts, categoryId, field, old -> new } once log storage
    // is chosen. The per-user identity is already available here via adminEmail.
    await writeCollectionMetafields(categoryId, data);
    revalidatePath('/cabinet-admin');
    revalidatePath('/cabinets/assembled-cabinets');
    revalidatePath('/cabinets/rta-cabinets');
    // Refresh the collection detail pages (Avon, Dover…) where the header, overview, gallery,
    // specifications, disclaimer, FAQ and assembly videos render — on both the shopping route
    // (/cabinets/*) and the explainers (/mykitchen/what-are-*-cabinets).
    revalidatePath('/cabinets', 'layout');
    revalidatePath('/mykitchen', 'layout');

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
}

/** Save the cabinet attribute master-lists (category 863): product lines, constructions, colors. */
export async function saveAttributesAction(data: CabinetAttributes): Promise<ActionResult> {
  const adminEmail = await getAdminEmail();

  if (!adminEmail || !(await isAdminAuthenticated())) {
    return { ok: false, error: 'Not authenticated.' };
  }

  try {
    await writeCabinetAttributes(data);
    revalidatePath('/cabinet-admin');
    // Attribute changes (e.g. a hex fix) propagate to every collection page (both journeys).
    revalidatePath('/cabinets', 'layout');
    revalidatePath('/mykitchen', 'layout');

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
}

/** Save the cabinet offers registry (category 863, offers.list). */
export async function saveOffersAction(offers: CabinetOffer[]): Promise<ActionResult> {
  const adminEmail = await getAdminEmail();

  if (!adminEmail || !(await isAdminAuthenticated())) {
    return { ok: false, error: 'Not authenticated.' };
  }

  try {
    await writeCabinetOffers(offers);
    revalidatePath('/cabinet-admin');
    // Offers render on every collection page.
    revalidatePath('/cabinets', 'layout');

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
}

/**
 * Save a product's editable CONTENT metafields (features grid, FAQ, product-info). View-only fields
 * (name/SKU/visibility/categories/sibling) are never written here — those stay in BC admin.
 */
export async function saveProductAction(
  productId: number,
  content: ProductContent,
): Promise<ActionResult> {
  const adminEmail = await getAdminEmail();

  if (!adminEmail || !(await isAdminAuthenticated())) {
    return { ok: false, error: 'Not authenticated.' };
  }

  try {
    await writeProductContent(productId, content);
    revalidatePath('/cabinet-admin');
    // Product content renders on the PDP; revalidate all product pages (slug not handy here).
    revalidatePath('/product', 'layout');

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
}

/** Save the program-wide FAQ (category 863), shown on the /cabinets/* pages. */
export async function saveProgramFaqAction(data: ProgramFaq): Promise<ActionResult> {
  const adminEmail = await getAdminEmail();

  if (!adminEmail || !(await isAdminAuthenticated())) {
    return { ok: false, error: 'Not authenticated.' };
  }

  try {
    await writeProgramFaq(data);
    revalidatePath('/cabinet-admin');
    revalidatePath('/cabinets/assembled-cabinets');
    revalidatePath('/cabinets/rta-cabinets');
    revalidatePath('/mykitchen', 'layout');

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
}

// Save the best-sellers gallery layout (category 863, gallery.best_sellers).
export async function saveGalleryAction(config: GalleryConfig): Promise<ActionResult> {
  const adminEmail = await getAdminEmail();

  if (!adminEmail || !(await isAdminAuthenticated())) {
    return { ok: false, error: 'Not authenticated.' };
  }

  try {
    await writeGalleryConfig(config);
    revalidatePath('/cabinet-admin');
    revalidatePath('/inspiration/best-sellers');

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
}

// "Recalculate now" on the 10×10 prices tab: drop the cached catalog prices behind the 10×10
// table (lib/estimator/live-prices.ts) so the next request sums them afresh, and re-render every
// page that shows a 10×10 figure. Records who pressed it and when (estimator.status).
export async function recalculateEstimatorAction(): Promise<ActionResult> {
  const adminEmail = await getAdminEmail();

  if (!adminEmail || !(await isAdminAuthenticated())) {
    return { ok: false, error: 'Not authenticated.' };
  }

  try {
    await writeEstimatorStatus({ recalculatedAt: new Date().toISOString(), by: adminEmail });
    updateTag(ESTIMATOR_PRICES_TAG);
    revalidatePath('/cabinet-admin');
    revalidatePath('/mykitchen', 'layout');
    revalidatePath('/cabinets', 'layout');
    revalidatePath('/resources/ten-by-ten-kitchen');
    revalidatePath('/');
    revalidatePath('/pro');

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Recalculation failed.' };
  }
}

// Save the showroom closures (holidays, one-off closed days): showrooms.closures on the Cabinets
// parent. Showroom pages, the locator and the booking calendars read it.
export async function saveClosuresAction(closures: ShowroomClosure[]): Promise<ActionResult> {
  const adminEmail = await getAdminEmail();

  if (!adminEmail || !(await isAdminAuthenticated())) {
    return { ok: false, error: 'Not authenticated.' };
  }

  try {
    await writeShowroomClosures(closures);
    updateTag(SHOWROOM_CLOSURES_TAG);
    revalidatePath('/cabinet-admin');
    revalidatePath('/showrooms', 'layout');
    revalidatePath('/book');
    revalidatePath('/mykitchen/free-design-consult');

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
}

// Save a category's SEO copy (seo.content + seo.h1). Every category page is rendered from the
// same route, so the whole route is revalidated; pages regenerate on their next visit.
export async function saveCategorySeoAction(
  categoryId: number,
  data: CategorySeo,
): Promise<ActionResult> {
  const adminEmail = await getAdminEmail();

  if (!adminEmail || !(await isAdminAuthenticated())) {
    return { ok: false, error: 'Not authenticated.' };
  }

  try {
    await writeCategorySeo(categoryId, data);
    revalidatePath('/cabinet-admin');
    revalidatePath('/[locale]/(default)/(faceted)/category/[slug]', 'page');

    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Save failed.' };
  }
}
