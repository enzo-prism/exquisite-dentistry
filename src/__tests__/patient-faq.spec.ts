import { expect, test } from '@playwright/test';

test('patient FAQs match the published answers and offer a direct follow-up call', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/faqs/');

  for (const [question, topic] of [
    [/How Much Will My Treatment Cost/i, /itemized estimate/i],
    [/Which Treatments Are Optional/i, /what can wait/i],
    [/Panoramic X-Ray/i, /cone beam CT .*iTero/i],
    [/Questions After Treatment/i, /follow-up visit/i],
  ]) {
    const trigger = page.getByRole('button', { name: question });
    await trigger.click();
    const answer = page.getByRole('region', { name: question });
    await expect(answer).toContainText(topic);
    const title = (await trigger.innerText()).trim();
    const published = await page.evaluate((name) => {
      const entries = Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
        .flatMap((script) => {
          const data = JSON.parse(script.textContent || '{}');
          return data['@graph'] ?? [data];
        })
        .filter((node) => node['@type'] === 'FAQPage')
        .flatMap((node) => node.mainEntity);
      return entries.filter((item) => item.name === name).map((item) => item.acceptedAnswer.text);
    }, title);
    expect(published).toHaveLength(1);
    await expect(answer).toHaveText(published[0]);
  }

  const followUp = page.getByRole('region', { name: /Questions After Treatment/i });
  await expect(followUp.getByRole('link', { name: '(323) 272-2388' }))
    .toHaveAttribute('href', 'tel:+13232722388');
});

test('questions fit small screens and topic switches keep the first result in reach', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('exquisite_analytics_consent_v2', 'denied');
    localStorage.setItem('exquisite_chatgpt_ads_measurement_consent_v2', 'denied');
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/faqs/');
  const topics = page.getByRole('navigation', { name: 'Filter questions by topic' });
  const first = page.getByRole('button', { name: /prepare for my first visit/i });
  await expect(first).toBeInViewport({ ratio: 1 });
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  for (const width of [320, 375, 390, 430, 768, 900, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(topics).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    for (const button of await topics.getByRole('button').all()) {
      expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /questions after treatment/i }).scrollIntoViewIfNeeded();
  await expect(topics).toBeInViewport({ ratio: 1 });
  await topics.getByRole('button', { name: 'Costs & insurance' }).click();
  await expect(first).toHaveCount(0);
  const costs = page.getByRole('button', { name: /treatment cost/i });
  await expect(costs).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'Verify benefits', exact: true })).toHaveAttribute('href', '/contact/#benefits-verification');
  await expect(page.getByRole('main').getByRole('link', { name: 'Payment plans' })).toHaveAttribute('href', '/payment-plans/');
  await topics.getByRole('button', { name: 'All questions' }).click();
  await expect(first).toBeVisible();
});

test('FAQ search prioritizes direct matches and recovers from empty results', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/faqs/');
  const input = page.getByRole('searchbox', { name: 'Search questions and answers' });
  await input.fill('xray');
  await expect(page.getByRole('region', { name: /panoramic/i })).toContainText('CBCT');
  await input.fill('ppo');
  await expect(page.getByRole('region', { name: /accept my dental insurance/i })).toContainText('PPO');
  await input.fill('Do you take my insurance?');
  await expect(page.getByRole('region', { name: /accept my dental insurance/i })).toBeVisible();
  await input.fill('zzz');
  await expect(page.getByRole('heading', { name: /try another search/i })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search field' }).click();
  await expect(input).toBeFocused();
  await input.fill('parking');
  await input.press('Enter');
  await expect(page.getByRole('region', { name: /where can i park/i })).toContainText('6227 Wilshire');
  await expect(page).toHaveURL(/\/faqs\/$/);
});
