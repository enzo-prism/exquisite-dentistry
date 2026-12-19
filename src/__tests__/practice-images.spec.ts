import { expect, test } from '@playwright/test';

test('practice photos load without requesting nonexistent WebP siblings', async ({ page, baseURL }) => {
  const requests: string[] = [];
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(baseURL!).origin) return route.abort();
    requests.push(url.pathname);
    return route.continue();
  });

  for (const [path, photo] of [
    ['/tour/', 'office-tour'],
    ['/client-experience/', 'patient-in-seat-talking-with-dentist'],
    ['/why-us/team-excellence/', 'cc21ce69-7e31-4fa0-851a-4ea17ff473a1'],
  ]) {
    await page.goto(path);
    const image = page.locator(`main img[src="/lovable-uploads/${photo}.png"]`).first();
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    expect(requests).not.toContain(`/lovable-uploads/${photo}.webp`);
  }
});
