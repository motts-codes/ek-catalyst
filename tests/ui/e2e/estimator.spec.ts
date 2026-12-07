import { expect, test } from '~/tests/fixtures';

// The 10x10 estimator and the pages that share its live price table. Prices are summed from the
// catalog on the server (lib/estimator/live-prices.ts), so these checks assert shape, not amounts.

const PRICE = /\$\d{1,3}(,\d{3})+/;

test('Estimator shell renders first, then prices a Star Avon kitchen', async ({ page }) => {
  await page.goto('/mykitchen/price-my-kitchen');

  // The hero is static and must not wait for the price table.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  const main = page.locator('main');
  const next = () => main.getByRole('button', { name: /^Continue/ }).click();
  // The picks are tiles: shapes are buttons, lines and doors ARIA radios.
  const pick = (text: RegExp) =>
    main.locator('button, [role="radio"]').filter({ hasText: text }).first().click();

  await pick(/L-Shape/);
  await next();
  await pick(/^Star/);
  await next();
  await pick(/^Avon/);
  await next();
  // Star doors come in one finish, chosen on arrival; Continue is live straight away.
  await next();

  await expect(main.getByText('Your 10×10 kitchen')).toBeVisible();
  await expect(main.getByText(PRICE).first()).toBeVisible();
  await expect(main.getByText(/Per linear foot/)).toBeVisible();
  await expect(main.getByText(/\/month/)).toBeVisible();
});

test('Assembled listing cards carry a live price and financing line', async ({ page }) => {
  await page.goto('/cabinets/assembled-cabinets');

  const main = page.locator('main');

  await expect(main.getByText(/As low as/i).first()).toBeVisible();
  await expect(main.getByText(PRICE).first()).toBeVisible();
});

test('A collection header shows the live 10×10 for its program', async ({ page }) => {
  await page.goto('/cabinets/assembled-cabinets/avon');

  const main = page.locator('main');

  await expect(main.getByText(PRICE).first()).toBeVisible();
  await expect(main.getByText(/\/month/).first()).toBeVisible();
});
