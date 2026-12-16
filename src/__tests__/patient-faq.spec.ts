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
