import { expect, test, type Page } from '@playwright/test';

/*
 * Christmas 2026 seasonal layer (src/lib/seasonal.ts,
 * src/components/seasonal/). The head script decides the season from the
 * browser clock before first paint; these tests pin the clock so they pass on
 * any date, then check that decorations never sit on copy or actions.
 */

const IN_SEASON = new Date('2026-12-15T19:00:00Z');
const OFF_SEASON = new Date('2027-02-10T19:00:00Z');

const preparePage = async (page: Page, now: Date) => {
  await page.clock.setFixedTime(now);
  await page.addInitScript(() => {
    localStorage.setItem('exquisite_analytics_consent_v2', 'denied');
    localStorage.setItem('exquisite_chatgpt_ads_measurement_consent_v2', 'denied');
  });
  await page.route('https://player.vimeo.com/**', (route) => route.abort());
  await page.route('https://files.withcherry.com/**', (route) => route.abort());
};

const seasonOf = (page: Page) =>
  page.evaluate(() => ({
    season: document.documentElement.getAttribute('data-ex-season'),
    motion: document.documentElement.getAttribute('data-ex-season-motion'),
    favicon: document.querySelector('link[rel~="icon"]')?.getAttribute('href') ?? null,
  }));

type Box = { x: number; y: number; width: number; height: number };
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('in season the homepage shows the holiday hero, greeting and seasonal favicon', async ({ page }) => {
  await preparePage(page, IN_SEASON);
  await page.goto('/');

  expect(await seasonOf(page)).toMatchObject({ season: 'christmas', favicon: '/seasonal/christmas-2026/icon.svg' });
  await expect(page.locator('.ex-hero-scene .ex-bow')).toBeVisible();
  await expect(page.locator('.ex-greeting')).toHaveText(/Happy Holidays/);
  await expect(page.locator('.ex-greeting')).toBeVisible();
  await expect(page.locator('.ex-footer-greeting')).toBeVisible();
  // Decorative art is hidden from assistive technology; the greeting is text.
  await expect(page.locator('.ex-hero-scene')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.ex-lights')).toHaveAttribute('aria-hidden', 'true');
});

test('off season, and with ?season=off, nothing seasonal renders', async ({ page }) => {
  await preparePage(page, OFF_SEASON);
  await page.goto('/');
  expect((await seasonOf(page)).season).toBeNull();
  await expect(page.locator('.ex-season-only:visible')).toHaveCount(0);
  expect((await seasonOf(page)).favicon).not.toContain('/seasonal/');

  await page.clock.setFixedTime(IN_SEASON);
  await page.goto('/?season=off');
  expect((await seasonOf(page)).season).toBeNull();
  await expect(page.locator('.ex-season-only:visible')).toHaveCount(0);

  // The opt-out sticks on later visits until ?season=auto.
  await page.goto('/about/');
  expect((await seasonOf(page)).season).toBeNull();
  await page.goto('/?season=auto');
  expect((await seasonOf(page)).season).toBe('christmas');
});

test('?season=christmas previews the theme off season', async ({ page }) => {
  await preparePage(page, OFF_SEASON);
  await page.goto('/?season=christmas');
  expect((await seasonOf(page)).season).toBe('christmas');
  await expect(page.locator('.ex-greeting')).toBeVisible();
});

test('reduced motion keeps the decorations but plays no seasonal motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await preparePage(page, IN_SEASON);
  await page.goto('/');
  expect(await seasonOf(page)).toMatchObject({ season: 'christmas', motion: null });
  await expect(page.locator('.ex-hero-scene .ex-bow')).toBeVisible();
  await expect(page.locator('.ex-dust')).toHaveCount(0);
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 360, height: 780 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`hero decorations stay clear of copy and actions at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await preparePage(page, IN_SEASON);
    await page.goto('/');

    await expect(page.locator('.ex-hero-scene .ex-bow')).toBeVisible();
    // Let the drop-in and swing finish.
    await page.waitForTimeout(4_800);

    const { art, ribbon, copy } = await page.evaluate(() => {
      const hero = document.querySelector('main section')!;
      const rect = (r: DOMRect) => ({ x: r.x, y: r.y, width: r.width, height: r.height });
      const shown = (element: Element) => {
        const style = getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0;
      };
      // Ornaments, bow, stars, tap targets and the pause button by their boxes.
      const art = [...hero.querySelectorAll('.ex-hero-scene .ex-bow, .ex-hero-scene .ex-hang .ex-art, .ex-hero-scene .ex-spark, .ex-hero-scene .ex-hit, .ex-pause')]
        .filter(shown)
        .map((element) => rect(element.getBoundingClientRect()))
        .filter((box) => box.width > 0);
      // The ribbon is a curve, so sample points along its satin stroke.
      const ribbon: Array<{ x: number; y: number }> = [];
      for (const path of hero.querySelectorAll<SVGPathElement>('.ex-swag__ribbon path:nth-of-type(3)')) {
        const matrix = path.getScreenCTM()!;
        const length = path.getTotalLength();
        for (let i = 0; i <= 240; i += 1) {
          const point = path.getPointAtLength((length * i) / 240).matrixTransform(matrix);
          ribbon.push({ x: point.x, y: point.y });
        }
      }
      // Copy by its rendered line boxes; actions by their full boxes.
      const copy: Array<ReturnType<typeof rect>> = [];
      for (const element of hero.querySelectorAll('h1, p, a, button, .ex-greeting__script')) {
        if (!shown(element) || element.closest('.ex-hero-scene') || element.matches('.ex-pause')) continue;
        if (element.matches('a, button')) {
          copy.push(rect(element.getBoundingClientRect()));
          continue;
        }
        const range = document.createRange();
        range.selectNodeContents(element);
        for (const line of range.getClientRects()) if (line.width > 0) copy.push(rect(line));
      }
      return { art, ribbon, copy };
    });

    expect(art.length).toBeGreaterThan(2);
    expect(ribbon.length).toBeGreaterThan(200);
    expect(copy.length).toBeGreaterThan(4);

    const RIBBON_HALF_WIDTH = 7;
    // Check every sample without generating a Playwright trace step per point.
    const ribbonBoxes = ribbon.map(point => ({
      x: point.x - RIBBON_HALF_WIDTH, y: point.y - RIBBON_HALF_WIDTH,
      width: RIBBON_HALF_WIDTH * 2, height: RIBBON_HALF_WIDTH * 2,
    }));
    for (const text of copy) {
      expect(art.find(piece => overlaps(piece, text)), `art overlaps ${JSON.stringify(text)}`).toBeUndefined();
      expect(ribbonBoxes.find(box => overlaps(box, text)), `ribbon overlaps ${JSON.stringify(text)}`).toBeUndefined();
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('the pause control stops the looping ambience and remembers the choice', async ({ page }) => {
  await preparePage(page, IN_SEASON);
  await page.goto('/');
  const pause = page.getByRole('button', { name: 'Pause holiday animations' });
  await expect(pause).toBeVisible();
  await expect(pause).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.ex-amb .ex-mote').first()).toBeAttached();
  const playState = () =>
    page.evaluate(() => getComputedStyle(document.querySelector('.ex-amb .ex-mote')!).animationPlayState);
  expect(await playState()).toBe('running');

  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  expect(await playState()).toBe('paused');
  expect(await page.evaluate(() => localStorage.getItem('ex-season-paused'))).toBe('1');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Pause holiday animations' })).toHaveAttribute('aria-pressed', 'true');
  expect(await playState()).toBe('paused');
});

test('reduced motion hides the pause control and runs no loops', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await preparePage(page, IN_SEASON);
  await page.goto('/');
  await expect(page.locator('.ex-hero-scene .ex-bow')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause holiday animations' })).toBeHidden();
  await expect(page.locator('.ex-amb')).toHaveCount(0);
});

test('the greeting follows the phase: Christmas Eve and New Year', async ({ page }) => {
  await preparePage(page, new Date('2026-12-24T20:00:00Z'));
  await page.goto('/');
  await expect(page.locator('.ex-greeting__script:visible')).toHaveText(/^Merry Christmas/);
  await expect(page.locator('.ex-footer-greeting__script:visible')).toHaveText('Merry Christmas');
  // The once-per-session Eve bow plays on the first homepage view.
  await expect(page.locator('.ex-hero-scene[data-moment="eve"]')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.ex-hero-scene[data-moment="eve"]')).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2026-12-27T20:00:00Z'));
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-ex-season', 'christmas');
  await expect(page.locator('.ex-greeting__script:visible')).toHaveCount(0);
  await page.goto('/?season=christmas&phase=newyear');
  expect(await page.evaluate(() => document.documentElement.getAttribute('data-ex-phase'))).toBe('newyear');
  await expect(page.locator('.ex-greeting__script:visible')).toHaveText(/^Happy New Year/);
});

test('the hero reveal waits for the analytics banner, then plays', async ({ page }) => {
  await page.clock.setFixedTime(IN_SEASON);
  await page.route('https://player.vimeo.com/**', (route) => route.abort());
  await page.route('https://files.withcherry.com/**', (route) => route.abort());
  await page.goto('/');
  const held = () => page.evaluate(() => document.documentElement.hasAttribute('data-ex-hold'));
  await expect(page.getByRole('region', { name: 'Analytics preferences' })).toBeVisible();
  expect(await held()).toBe(true);
  await page.getByRole('button', { name: 'Decline' }).click();
  await expect.poll(held).toBe(false);
});

test('tapping an ornament swings it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preparePage(page, IN_SEASON);
  await page.goto('/');
  await page.waitForTimeout(3_500);
  const ornament = page.locator('.ex-hero-scene .ex-hang').nth(1);
  await ornament.locator('.ex-hit').click();
  await expect(ornament).toHaveAttribute('data-tap', '');
});
