import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL!).origin
    ? route.continue()
    : route.abort());
});

for (const width of [320, 1440]) {
  test(`first-visit search is usable at ${width}px and can recover a failed request`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.route('**/search-index.json', route => route.fulfill({ status: 503 }));
    await page.goto('/');
    const consent = page.locator('section[aria-label="Analytics preferences"]');
    await expect(consent).toBeVisible();
    if (width === 320) await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await page.getByRole('button', { name: 'Search site', exact: true }).click();
    const search = page.getByRole('dialog', { name: 'Search the site' });
    await expect(search).toBeVisible();
    await expect(consent).toBeHidden();
    await search.getByRole('combobox').fill('veneers');
    await expect(search.getByText('No results found.')).toHaveCount(0);
    await expect(search.getByRole('status')).toContainText('Search results couldn’t load.');
    await page.unroute('**/search-index.json');
    await search.getByRole('button', { name: 'Retry search' }).click();
    const first = search.getByRole('option').first();
    await expect(first).toContainText(/porcelain veneers/i);
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => first.evaluate(row => {
      const bounds = row.getBoundingClientRect();
      const list = row.closest('[role="listbox"]')!.getBoundingClientRect();
      return bounds.top >= list.top && bounds.bottom <= list.bottom;
    })).toBe(true);
    await search.getByRole('combobox').press('Escape');
    await expect(search).toBeHidden();
    await expect(consent).toBeVisible();
    await expect(page.getByRole('button', { name: width === 320 ? 'Open navigation menu' : 'Search site', exact: true })).toBeFocused();

    if (width === 320) await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await page.getByRole('button', { name: 'Search site', exact: true }).click();
    const input = search.getByRole('combobox');
    await input.fill('veneers');
    await expect(first).toContainText(/porcelain veneers/i);
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await input.press('ArrowDown');
    await expect(first).toHaveAttribute('aria-selected', 'false');
    await input.press('ArrowUp');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/veneers\/$/);
  });
}

test('restorative and financing links place their sections below the header', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  await page.getByRole('link', { name: 'Explore Full Mouth Reconstruction' }).click();
  for (const id of ['restorative', 'payment-plan-options']) {
    if (id === 'payment-plan-options') {
      await page.goto('/payment-plans/');
      await page.getByRole('link', { name: 'See Cherry Options', exact: true }).click();
    }
    await expect(page).toHaveURL(new RegExp('#' + id + '$'));
    await expect.poll(() => page.locator('#' + id).evaluate(node => {
      const top = node.getBoundingClientRect().top;
      const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
      return top >= headerBottom - 1 && top < window.innerHeight / 2;
    })).toBe(true);
  }
});

test('clearing the article filter returns the keyboard to its search field', async ({ page }) => {
  await page.goto('/blog/');
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  const field = page.getByRole('textbox', { name: 'Search articles' });
  await field.fill('veneers');
  const clear = page.getByRole('button', { name: 'Clear article search' });
  await clear.focus();
  await clear.press('Enter');
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
  await expect(page.getByRole('button', { name: 'All Articles', pressed: true })).toBeVisible();
});

test('veneer contact accepts formatted telephone numbers and catches typing errors', async ({ page }) => {
  await page.goto('/veneers/contact/');
  const phone = page.locator('input[type="tel"]');
  for (const value of ['(323) 555-0123', '+1 323 555 0123', '']) {
    await phone.fill(value);
    expect(await phone.evaluate(input => (input as HTMLInputElement).checkValidity())).toBe(true);
  }
  await phone.fill('wrongnumber');
  expect(await phone.evaluate(input => (input as HTMLInputElement).validity.patternMismatch)).toBe(true);
});

test('archived veneer blog cards open articles without offering unavailable replies', async ({ page }) => {
  await page.goto('/veneers/blog/');
  const cards = page.locator('article');
  await expect(cards.first()).toBeVisible();
  await expect(cards.first().getByRole('link').first()).toHaveAttribute('href', /\/veneers\//);
  await expect(cards.locator('a[href$="#respond"]')).toHaveCount(0);
});
