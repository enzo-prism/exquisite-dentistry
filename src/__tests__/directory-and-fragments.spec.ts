import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL!).origin
    ? route.continue() : route.abort());
  await page.addInitScript(() => {
    if (window.top !== window) return;
    localStorage.setItem('exquisite_analytics_consent_v2', 'denied');
    localStorage.setItem('exquisite_chatgpt_ads_measurement_consent_v2', 'denied');
  });
});

test('the directory serves both route forms and lists each published URL once', async ({ page, request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  const published = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), match => new URL(match[1]).pathname);
  for (const path of ['/sitemap/', '/sitemap']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Site Map');
    const links = page.locator('main ul a');
    await expect(links).toHaveCount(published.length);
    const entries = await links.evaluateAll(nodes => nodes.map(node => ({
      href: node.getAttribute('href'), text: node.textContent?.trim(),
    })));
    expect(entries.map(entry => entry.href).sort()).toEqual(published.sort());
    expect(entries.every(entry => entry.text && !entry.text.startsWith('/'))).toBe(true);
  }
  await page.getByRole('link', { name: 'Schedule Consultation', exact: true }).click();
  await expect(page.locator('#request-callback')).toBeAttached();
});

async function expectDestination(page: Page, id: string) {
  await expect.poll(() => page.locator('#' + id).evaluate(node => {
    const top = node.getBoundingClientRect().top;
    const header = document.querySelector('header.sticky')?.getBoundingClientRect().bottom ?? 0;
    return top >= header - 1 && top < innerHeight / 2;
  })).toBe(true);
}

test('story and close-up links reach their sections through client navigation', async ({ page }) => {
  await page.goto('/transformation-stories/');
  await page.getByRole('link', { name: 'View Stories', exact: true }).click();
  await expectDestination(page, 'stories');
  await page.goto('/blog/veneers-before-after-los-angeles/');
  await page.getByRole('link', { name: 'View More Close-Ups' }).click();
  await expectDestination(page, 'smile-gallery-sliders');
});

for (const path of [
  '/schedule-consultation/#request-callback', '/schedule-consultation/#book-online',
  '/contact/#benefits-verification', '/dental-implants/#aftercare', '/zoom-whitening/#cost',
  '/smile-gallery/#smile-gallery-sliders', '/lp/chatgpt/#consultation-form',
]) {
  test(`direct navigation positions ${path} below the header`, async ({ page }) => {
    await page.goto(path);
    if (path.includes('smile-gallery')) {
      // The sections above this target must retain their height as photos load.
      await page.locator('#patient-cases').waitFor();
      await page.locator('#patient-cases img').evaluateAll(images =>
        Promise.all(images.map(image => (image as HTMLImageElement).decode())));
    }
    await expectDestination(page, path.split('#')[1]);
  });
}

test('small screens fit the practice and scanner pages with a single main landmark', async ({ page }) => {
  for (const path of ['/about/', '/itero-scanner/', '/blog/', '/missing-page/']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByRole('main')).toHaveCount(1);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 768, 1024]) {
      await page.setViewportSize({ width, height: 740 });
      // Give responsive images and breakpoint-dependent controls a chance to reflow.
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
        message: `${path} at ${width}px`,
      }).toBeLessThanOrEqual(width);
    }
  }
});

test('testimonial forms open once and leave the practice page available', async ({ page, context }) => {
  const requests: string[] = [];
  await context.route('https://*.typeform.com/**', route => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: '<p>Form fixture</p>' });
  });
  await page.goto('/share-your-story/');
  const original = page.url();
  for (const [label, form] of [
    ['Start Written Testimonial', 'noSwdJPG'],
    ['Submit Video Testimonial', 'pqnIKFYQ'],
  ]) {
    const newPage = context.waitForEvent('page');
    await page.getByRole('button', { name: label }).click();
    const popup = await newPage;
    await expect(popup.getByText('Form fixture')).toBeVisible();
    expect(new URL(popup.url()).pathname).toBe('/to/' + form);
    expect(await popup.evaluate(() => window.opener)).toBeNull();
    await expect(page).toHaveURL(original);
    await popup.close();
  }
  expect(requests).toHaveLength(2);
  const schema = await page.locator('script[type="application/ld+json"]').evaluateAll(scripts =>
    scripts.map(script => JSON.parse(script.textContent || '{}')).find(data => data.potentialAction?.[0]?.name === 'Submit Written Testimonial')
  );
  expect(schema.url).toBe(await page.locator('link[rel="canonical"]').getAttribute('href'));
  expect(schema.breadcrumb.itemListElement[1].item).toBe(schema.url);
});
