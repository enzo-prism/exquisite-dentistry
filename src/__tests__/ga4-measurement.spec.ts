import { expect, test, type Page } from '@playwright/test';
import {
  extractInlineGoogleTagSnippet,
  installAnalyticsHostOverride,
  installCanonicalAnalyticsHost,
  LOCAL_AND_PREVIEW_ANALYTICS_HOSTS,
} from './analyticsTestHost';
import {
  CANONICAL_ANALYTICS_HOSTS,
  isChatGptAdsLandingPath,
  isCanonicalAnalyticsHost,
} from '../utils/analyticsHost';

type GtagCommand = [string, string | Date | Record<string, unknown>, Record<string, unknown>?];

const FORM_ENDPOINT = 'https://formspree.io/f/xkgknpkl';
const USER_FIXTURES = {
  name: 'Privacy Fixture Person',
  email: 'privacy-fixture@example.test',
  phone: '3235550199',
  message: 'Private fixture message about a dental appointment',
};

const PRODUCTION_GOOGLE_TAG_IDS = ['G-1MZGF2XNB5', 'AW-11373090310'] as const;

const isProductionGoogleAnalyticsUrl = (url: string) => PRODUCTION_GOOGLE_TAG_IDS.some((id) => url.includes(id));

const blockAnalyticsVendors = async (page: Page) => {
  await page.route(/https:\/\/(?:www\.)?googletagmanager\.com\/.*/, (route) => route.abort());
  await page.route(/https:\/\/(?:www\.)?google-analytics\.com\/.*/, (route) => route.abort());
  await page.route(/https:\/\/static\.hotjar\.com\/.*/, (route) => route.abort());
  await page.route(/https:\/\/va\.vercel-scripts\.com\/.*/, (route) => route.abort());
};

const collectProductionGoogleRequests = (page: Page) => {
  const vendorRequests: string[] = [];
  page.on('request', (request) => {
    if (isProductionGoogleAnalyticsUrl(request.url())) {
      vendorRequests.push(request.url());
    }
  });
  return vendorRequests;
};

const readDataLayer = async (page: Page): Promise<GtagCommand[]> => page.evaluate(() => {
  const layer = window.dataLayer ?? [];

  return layer.map((entry) => {
    if (Array.isArray(entry)) return entry;
    if (entry && typeof entry === 'object' && 'length' in entry) {
      return Array.from(entry as ArrayLike<unknown>);
    }
    return entry;
  }) as GtagCommand[];
});

const eventCommands = (commands: GtagCommand[], eventName?: string) => commands.filter(
  (command) => command[0] === 'event' && (!eventName || command[1] === eventName),
);

const consentCommands = (commands: GtagCommand[], action: 'default' | 'update') => commands.filter(
  (command) => command[0] === 'consent' && command[1] === action,
);

const acceptAnalytics = async (page: Page) => {
  const button = page.getByRole('button', {
    name: /accept(?: all| analytics)?|allow measurement/i,
  });
  await expect(button).toBeVisible();
  await button.click();
};

const rejectAnalytics = async (page: Page) => {
  const button = page.getByRole('button', {
    name: /reject(?: all| analytics)?|decline(?: analytics)?|necessary only/i,
  });
  await expect(button).toBeVisible();
  await button.click();
};

const clearDataLayer = async (page: Page) => {
  await page.evaluate(() => {
    window.dataLayer = [];
  });
};

const findStoredAttribution = async (page: Page) => page.evaluate(() => {
  for (let index = 0; index < sessionStorage.length; index += 1) {
    const key = sessionStorage.key(index);
    if (!key) continue;
    const raw = sessionStorage.getItem(key);
    if (!raw) continue;

    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed.utm_source || parsed.gclid || parsed.click_ids) return parsed;
    } catch {
      // Ignore unrelated session storage values.
    }
  }

  return null;
});

const flattenPrimitiveLeaves = (value: unknown, path = 'root'): Array<{ path: string; value: unknown }> => {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => flattenPrimitiveLeaves(item, `${path}[${index}]`));
  }

  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) => flattenPrimitiveLeaves(child, `${path}.${key}`));
  }

  return [{ path, value }];
};

const assertPrivacySafeGaEvents = (commands: GtagCommand[]) => {
  const events = eventCommands(commands);
  const serialized = JSON.stringify(events).toLowerCase();

  for (const fixture of Object.values(USER_FIXTURES)) {
    expect(serialized).not.toContain(fixture.toLowerCase());
  }

  expect(serialized).not.toMatch(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  const nonPageEvents = events.filter(event => event[1] !== 'page_view');
  expect(JSON.stringify(nonPageEvents)).not.toContain('gclid-fixture-123');
  expect(JSON.stringify(nonPageEvents)).not.toContain('gbraid-fixture-456');
  expect(JSON.stringify(nonPageEvents)).not.toContain('wbraid-fixture-789');

  for (const command of events) {
    const params = command[2] ?? {};
    expect(params).not.toHaveProperty('custom_parameters');

    for (const [key, value] of Object.entries(params)) {
      expect(value, `GA4 event parameter ${key} must be flat`).not.toEqual(expect.any(Object));
      expect([
        'name',
        'email',
        'phone',
        'phone_number',
        'message',
        'carrier',
        'plan_name',
        'member_id',
        'query',
        'user_agent',
      ]).not.toContain(key.toLowerCase());
    }
  }

  for (const leaf of flattenPrimitiveLeaves(events)) {
    if (typeof leaf.value !== 'string') continue;
    expect(leaf.value, `PII-like email at ${leaf.path}`).not.toMatch(
      /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
    );
    expect(leaf.value, `PII-like US phone at ${leaf.path}`).not.toMatch(
      /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/,
    );
  }
};

const fillValidContactForm = async (page: Page) => {
  // The native control is intentionally sr-only. DOM click keeps the React
  // change event while avoiding sticky-header and transition hit-testing.
  const persona = page.getByRole('radio', { name: 'Thinking about becoming a new patient' });
  await persona.evaluate((radio: HTMLInputElement) => radio.click());
  await expect(persona).toBeChecked();
  await page.getByLabel('Name', { exact: true }).fill(USER_FIXTURES.name);
  await page.getByLabel('Email', { exact: true }).fill(USER_FIXTURES.email);
  await page.locator('#phone').fill(USER_FIXTURES.phone);
  await page.getByLabel('Message', { exact: true }).fill(USER_FIXTURES.message);
};

test.describe('GA4 measurement on canonical hosts', () => {
test.beforeEach(async ({ page }) => {
  await blockAnalyticsVendors(page);
  await installCanonicalAnalyticsHost(page);
});

test('queues denied consent by default and honors explicit accept or reject', async ({ page }) => {
  const vendorRequests = collectProductionGoogleRequests(page);
  await page.goto('/');

  const initialCommands = await readDataLayer(page);
  const defaults = consentCommands(initialCommands, 'default');
  expect(defaults).toHaveLength(1);
  expect(defaults[0]?.[2]).toMatchObject({
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  const configs = initialCommands.filter((command) => command[0] === 'config');
  expect(configs.map((config) => config[1])).toEqual(['G-1MZGF2XNB5']);
  expect(new Set(configs.map((config) => config[1])).size).toBe(configs.length);
  expect(configs.filter((config) => String(config[1]).startsWith('G-')).length).toBeGreaterThan(0);
  for (const config of configs) {
    expect(config[1]).toMatch(/^(?:G|AW)-[A-Z0-9]+$/);
    expect(config[2]).toMatchObject({ send_page_view: false });
    expect(initialCommands.indexOf(defaults[0])).toBeLessThan(initialCommands.indexOf(config));
  }

  await acceptAnalytics(page);
  const afterChoice = await readDataLayer(page);
  expect(afterChoice.filter(command => command[0] === 'config' && command[1] === 'AW-11373090310')).toHaveLength(1);
  const accepted = consentCommands(afterChoice, 'update');
  expect(accepted).toHaveLength(1);
  expect(accepted[0]?.[2]).toMatchObject({
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  await expect.poll(() => page.evaluate(() => localStorage.getItem('exquisite_analytics_consent_v2'))).toBe('granted');
  await page.waitForTimeout(100);
  expect(vendorRequests).toEqual([
    expect.stringContaining('googletagmanager.com/gtag/js?id=G-1MZGF2XNB5'),
  ]);

  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await rejectAnalytics(page);

  const rejected = consentCommands(await readDataLayer(page), 'update');
  expect(rejected.at(-1)?.[2]).toMatchObject({
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  await expect.poll(() => page.evaluate(() => localStorage.getItem('exquisite_analytics_consent_v2'))).toBe('denied');
});

test('cross-tab consent revocation updates Google storage and blocks Vercel events', async ({ page, context }) => {
  // Exercise a route where Google is allowed. The paid healthcare landing
  // intentionally never initializes Google, even when consent is granted.
  await page.goto('/contact/');
  await acceptAnalytics(page);
  const other = await context.newPage();
  await blockAnalyticsVendors(other);
  await other.goto('/privacy-policy/');
  await Promise.all([
    page.waitForEvent('load'),
    other.evaluate(() => localStorage.setItem('exquisite_analytics_consent_v2', 'denied')),
  ]);
  await expect.poll(async () => consentCommands(await readDataLayer(page), 'default').at(-1)?.[2]?.analytics_storage).toBe('denied');
  await page.evaluate(() => {
    (window as typeof window & { recordedVa?: unknown[] }).recordedVa = [];
    window.va = (...args: unknown[]) => { (window as typeof window & { recordedVa?: unknown[] }).recordedVa?.push(args); };
  });
  const phone = page.locator('a[href^="tel:"]').first();
  await phone.evaluate(anchor => anchor.addEventListener('click', event => event.preventDefault(), { once: true }));
  await phone.click();
  expect(await page.evaluate(() => (window as typeof window & { recordedVa?: unknown[] }).recordedVa)).toEqual([]);
  await other.close();
});

test('reopens privacy choices on mobile and persists consent revocation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.addInitScript(() => {
    if (localStorage.getItem('exquisite_analytics_consent_v2') === null) {
      localStorage.setItem('exquisite_analytics_consent_v2', 'granted');
      localStorage.setItem('exquisite_chatgpt_ads_measurement_consent_v2', 'granted');
    }
  });
  await page.goto('/');

  const privacyChoices = page.getByRole('button', { name: 'Privacy choices' });
  await privacyChoices.scrollIntoViewIfNeeded();
  await privacyChoices.click();

  const decline = page.getByRole('button', { name: 'Decline' });
  const allow = page.getByRole('button', { name: 'Allow measurement' });
  await expect(decline).toBeVisible();
  await expect(allow).toBeVisible();
  for (const control of [decline, allow]) {
    const box = await control.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }

  await Promise.all([
    page.waitForLoadState('domcontentloaded'),
    decline.click(),
  ]);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('exquisite_analytics_consent_v2'))).toBe('denied');
  await expect(page.getByRole('region', { name: 'Analytics preferences' })).toBeHidden();
  await expect.poll(async () => {
    const defaults = consentCommands(await readDataLayer(page), 'default');
    return defaults.at(-1)?.[2];
  }).toMatchObject({ analytics_storage: 'denied' });
  await expect(page.locator('script[src*="_vercel/insights"], script[src*="va.vercel"]')).toHaveCount(0);
});

test('queues a sanitized organic landing view even when the app bundle never runs', async ({ page }) => {
  await page.route('**/*', route =>
    route.request().resourceType() === 'script' ? route.abort() : route.continue());
  await page.goto('/koreatown-dentist/?email=private%40example.test#private', {
    referer: 'https://www.google.com/search?q=private',
  });
  const commands = await readDataLayer(page);
  const views = eventCommands(commands, 'page_view');
  expect(views).toHaveLength(1);
  expect(views[0][2]).toMatchObject({
    page_path: '/koreatown-dentist',
    // WebKit may trim a cross-origin referrer to its origin.
    page_referrer: expect.stringMatching(/^https:\/\/www\.google\.com\/(?:search)?$/),
  });
  expect(views[0][2]?.page_location).toBe(new URL('/koreatown-dentist', page.url()).href);
  const defaults = consentCommands(commands, 'default');
  expect(defaults[0][2]?.analytics_storage).toBe('denied');
  expect(commands.indexOf(defaults[0])).toBeLessThan(commands.indexOf(views[0]));
});

test('emits one sanitized manual page_view per initial and SPA route', async ({ page }) => {
  await page.goto('/?utm_source=google&utm_campaign=veneers&gclid=gclid-fixture-123#private-fragment');

  await expect.poll(async () => eventCommands(await readDataLayer(page), 'page_view').length).toBe(1);
  await page.evaluate(() => {
    history.pushState({}, '', '/veneers/cost-los-angeles/?utm_content=private#results');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page).toHaveURL(/\/veneers\/cost-los-angeles\//);
  await expect.poll(async () => eventCommands(await readDataLayer(page), 'page_view').length).toBe(2);
  const veneersGuideTitle = await page.title();

  await page.evaluate(() => {
    history.pushState({}, '', '/contact/?email=privacy-fixture%40example.test#contact-form');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page).toHaveURL(/\/contact\//);
  await expect.poll(async () => eventCommands(await readDataLayer(page), 'page_view').length).toBe(3);
  const contactTitle = await page.title();

  const views = eventCommands(await readDataLayer(page), 'page_view');
  expect(views.map((view) => view[2]?.page_path)).toEqual(['/', '/veneers/cost-los-angeles', '/contact']);
  expect(views.map((view) => new URL(String(view[2]?.page_location)).pathname.replace(/\/+$/, '') || '/')).toEqual([
    '/',
    '/veneers/cost-los-angeles',
    '/contact',
  ]);
  expect(views[1]?.[2]?.page_title).toBe(veneersGuideTitle);
  expect(views[2]?.[2]?.page_title).toBe(contactTitle);
  expect(views[0]?.[2]).not.toHaveProperty('page_referrer');
  for (const view of views) {
    expect(view[2]?.page_title).toEqual(expect.any(String));
    expect(String(view[2]?.page_location)).not.toContain('#');
    expect(String(view[2]?.page_location)).not.toContain('email=');
    if (view[2]?.page_referrer) {
      expect(String(view[2].page_referrer)).not.toMatch(/[?#]/);
    }
  }
  expect(String(views[0]?.[2]?.page_location)).toContain('utm_source=google');
  expect(JSON.stringify(views)).not.toContain('#');
  assertPrivacySafeGaEvents(views);
});

test('redacts PII-like URL paths from config and manual page views', async ({ page }) => {
  await page.goto('/privacy-fixture%40example.test?utm_source=google&gclid=safe-click-id');

  await expect.poll(async () => eventCommands(await readDataLayer(page), 'page_view').length).toBe(1);
  let commands = await readDataLayer(page);
  const configs = commands.filter((command) => command[0] === 'config');
  expect(configs.length).toBeGreaterThan(0);
  for (const config of configs) {
    const location = String(config[2]?.page_location);
    expect(new URL(location).pathname).toBe('/redacted');
    expect(location).toContain('utm_source=google');
    expect(location).toContain('gclid=safe-click-id');
  }
  expect(eventCommands(commands, 'page_view')[0]?.[2]).toMatchObject({
    page_path: '/redacted',
  });
  assertPrivacySafeGaEvents(commands);

  await page.goto('/323-555-0199?utm_source=privacy-fixture%40example.test');
  await expect.poll(async () => eventCommands(await readDataLayer(page), 'page_view').length).toBe(1);
  commands = await readDataLayer(page);
  for (const config of commands.filter((command) => command[0] === 'config')) {
    const location = String(config[2]?.page_location);
    expect(new URL(location).pathname).toBe('/redacted');
    expect(location).not.toContain('privacy-fixture');
  }
  assertPrivacySafeGaEvents(commands);
});

test('captures coherent campaign visits and retains attribution on untagged navigation', async ({ page }) => {
  await page.goto(
    '/?utm_source=google&utm_medium=cpc&utm_campaign=veneers&utm_term=smile&utm_content=hero'
      + '&gclid=gclid-fixture-123&gbraid=gbraid-fixture-456&wbraid=wbraid-fixture-789',
  );

  const firstTouch = await findStoredAttribution(page);
  expect(firstTouch).not.toBeNull();
  expect(firstTouch).toMatchObject({
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: 'veneers',
    utm_term: 'smile',
    utm_content: 'hero',
  });
  expect(JSON.stringify(firstTouch)).toContain('gclid-fixture-123');
  expect(JSON.stringify(firstTouch)).toContain('gbraid-fixture-456');
  expect(JSON.stringify(firstTouch)).toContain('wbraid-fixture-789');

  await page.evaluate(() => {
    history.pushState({}, '', '/contact/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(await findStoredAttribution(page)).toEqual(firstTouch);

  await page.goto('/?utm_source=replacement&utm_campaign=new-campaign');
  expect(await findStoredAttribution(page)).toEqual({
    utm_source: 'replacement', utm_campaign: 'new-campaign',
  });
  assertPrivacySafeGaEvents(await readDataLayer(page));
});

test('records the veneer guide case links as intent and leaves leads to accepted intake', async ({ page }) => {
  await page.goto('/blog/the-shapes-and-styles-of-dental-veneers/');
  const example = page.locator('figure.veneer-shape-example');
  await expect(example.locator('img')).toHaveCount(2);
  await expect(example.getByRole('link', { name: 'Explore veneer cases in the smile gallery' }))
    .toHaveAttribute('href', '/smile-gallery/?treatment=veneers#smile-gallery-cases');
  await expect(example.getByRole('link', { name: 'Discuss veneer options with Dr. Aguil' }))
    .toHaveAttribute('href', '/schedule-consultation/?service=porcelain-veneers');
  await clearDataLayer(page);
  for (const link of await example.getByRole('link').all()) {
    await link.evaluate(anchor => anchor.addEventListener('click', event => event.preventDefault()));
    await link.click();
  }
  const commands = await readDataLayer(page);
  expect(eventCommands(commands, 'cta_click').map(command => command[2]?.cta_location))
    .toEqual(['shape_guide_gallery']);
  expect(eventCommands(commands, 'schedule_click').map(command => command[2]?.cta_location))
    .toEqual(['shape_guide_consult']);
  expect(eventCommands(commands, 'generate_lead')).toHaveLength(0);
  assertPrivacySafeGaEvents(commands);
});

test('dedupes phone and scheduling intent and keeps GA4 parameters flat', async ({ page }) => {
  await page.goto('/schedule-consultation/');
  await clearDataLayer(page);

  const phone = page.locator('a[data-analytics-source][href^="tel:"]').first();
  await phone.evaluate((anchor) => anchor.addEventListener('click', (event) => event.preventDefault()));
  await phone.click();

  const schedule = page.locator('a[href^="/schedule-consultation"]').first();
  await schedule.evaluate((anchor) => anchor.addEventListener('click', (event) => event.preventDefault()));
  await schedule.click();

  const commands = await readDataLayer(page);
  expect(eventCommands(commands, 'contact_click')).toHaveLength(1);
  expect(eventCommands(commands, 'schedule_click')).toHaveLength(1);
  assertPrivacySafeGaEvents(commands);
});

test('plain telephone anchors emit one privacy-safe phone event', async ({ page }) => {
  await page.goto('/client-experience/');
  await clearDataLayer(page);
  const phone = page.locator('a[href^="tel:"]').first();
  await phone.evaluate((anchor) => anchor.addEventListener('click', (event) => event.preventDefault()));
  await phone.click();

  const commands = await readDataLayer(page);
  const phoneEvents = eventCommands(commands, 'contact_click');
  expect(phoneEvents).toHaveLength(1);
  expect(phoneEvents[0]?.[2]).toMatchObject({ interaction_method: 'phone' });
  expect(phoneEvents[0]?.[2]).not.toHaveProperty('custom_parameters');
  expect(JSON.stringify(phoneEvents)).not.toContain('+13232722388');
  assertPrivacySafeGaEvents(commands);
});

test('schedule links without local handlers emit one consultation event', async ({ page }) => {
  await page.goto('/locations/');
  await clearDataLayer(page);
  const schedule = page.locator('a[href^="/schedule-consultation"]').first();
  await schedule.evaluate((anchor) => anchor.addEventListener('click', (event) => event.preventDefault()));
  await schedule.click();

  const commands = await readDataLayer(page);
  const scheduleEvents = eventCommands(commands, 'schedule_click');
  expect(scheduleEvents).toHaveLength(1);
  expect(scheduleEvents[0]?.[2]).toMatchObject({ interaction_method: 'schedule' });
  expect(scheduleEvents[0]?.[2]).not.toHaveProperty('custom_parameters');
  assertPrivacySafeGaEvents(commands);
});

test('testimonial actions stay generic CTAs and never become schedule intent', async ({ page }) => {
  await page.goto('/share-your-story/');
  await clearDataLayer(page);
  await page.evaluate(() => {
    window.open = (() => window) as typeof window.open;
  });
  await page.getByRole('button', { name: 'Start Written Testimonial' }).click();

  const commands = await readDataLayer(page);
  expect(eventCommands(commands, 'cta_click')).toHaveLength(1);
  expect(eventCommands(commands, 'schedule_click')).toHaveLength(0);
  assertPrivacySafeGaEvents(commands);
});

test('successful Formspree response emits exactly one privacy-safe generate_lead', async ({ page }) => {
  let formspreeRequests = 0;
  await page.route(FORM_ENDPOINT, async (route) => {
    formspreeRequests += 1;
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await page.goto('/contact/');
  await acceptAnalytics(page);
  await clearDataLayer(page);
  await fillValidContactForm(page);
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(page.getByText('Thanks for reaching out!')).toBeVisible();

  const commands = await readDataLayer(page);
  expect(formspreeRequests).toBe(1);
  expect(eventCommands(commands, 'generate_lead')).toHaveLength(1);
  expect(eventCommands(commands, 'form_submission_accepted')).toHaveLength(1);
  expect(eventCommands(commands, 'form_submission_accepted')[0][2]).toMatchObject({
    form_type: 'website_contact', interaction_method: 'form', cta_location: 'contact',
  });
  assertPrivacySafeGaEvents(commands);
});

test('strips query strings from event page_location and page_referrer', async ({ page }) => {
  await page.goto('/contact/?email=test%40example.invalid&phone=5550000', {
    referer: 'https://www.google.com/search?q=test%40example.invalid&phone=5550000',
  });
  await acceptAnalytics(page);
  await clearDataLayer(page);

  const phone = page.locator('a[href^="tel:"]').first();
  await phone.evaluate((anchor) => anchor.addEventListener('click', (event) => event.preventDefault(), { once: true }));
  await phone.click();

  const commands = await readDataLayer(page);
  const events = eventCommands(commands, 'contact_click');
  expect(events).toHaveLength(1);
  const params = events[0]?.[2] ?? {};
  expect(String(params.page_location)).toBe(new URL('/contact', page.url()).href);
  expect(String(params.page_location)).not.toMatch(/[?#]/);
  expect(params).toHaveProperty('page_referrer');
  expect(String(params.page_referrer)).not.toMatch(/[?#]/);
  expect(String(params.page_referrer)).toMatch(/^https:\/\/www\.google\.com(?:\/search)?$/);
  expect(JSON.stringify(events)).not.toContain('email=');
  expect(JSON.stringify(events)).not.toContain('phone=');
  expect(JSON.stringify(events)).not.toContain('5550000');
  expect(JSON.stringify(events)).not.toContain('example.invalid');
  assertPrivacySafeGaEvents(commands);
});

test('credits a confirmed lead to the contact route after client-side navigation', async ({ page }) => {
  await page.route(FORM_ENDPOINT, route => route.fulfill({
    status: 200, contentType: 'application/json', body: '{"ok":true}',
  }));
  await page.goto('/koreatown-dentist/', { referer: 'https://www.google.com/' });
  await acceptAnalytics(page);
  await page.evaluate(() => {
    history.pushState({}, '', '/contact/?email=private%40example.test');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await fillValidContactForm(page);
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(page.getByText('Thanks for reaching out!')).toBeVisible();
  const commands = await readDataLayer(page);
  for (const event of ['form_submission_accepted', 'generate_lead']) {
    const receipts = eventCommands(commands, event);
    expect(receipts).toHaveLength(1);
    expect(receipts[0][2]).toMatchObject({
      page_location: new URL('/contact', page.url()).href,
      page_referrer: new URL('/koreatown-dentist', page.url()).href,
    });
  }
});

test('successful benefits request does not count as a new-patient lead', async ({ page }) => {
  await page.route(FORM_ENDPOINT, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await page.goto('/contact/');
  await acceptAnalytics(page);
  await clearDataLayer(page);

  await page.locator('#benefits-name').fill(USER_FIXTURES.name);
  await page.locator('#benefits-email').fill(USER_FIXTURES.email);
  await page.locator('#benefits-phone').fill(USER_FIXTURES.phone);
  await page.locator('#benefits-carrier').fill('Private Carrier Fixture');
  await page.locator('#benefits-plan-name').fill('Private Plan Fixture');
  await page.getByRole('button', { name: 'Request Benefits Review' }).click();
  await expect(page.getByText('Thank you. Our team will follow up about your PPO benefits.')).toBeVisible();

  const commands = await readDataLayer(page);
  const leads = eventCommands(commands, 'generate_lead');
  expect(leads).toHaveLength(0);
  expect(eventCommands(commands, 'form_submission_accepted')).toHaveLength(1);
  expect(eventCommands(commands, 'form_submission_accepted')[0][2]?.form_type).toBe('website_other');
  const serialized = JSON.stringify(leads).toLowerCase();
  expect(serialized).not.toContain('private carrier fixture');
  expect(serialized).not.toContain('private plan fixture');
  expect(serialized).not.toContain('insurance_benefits_request');
  assertPrivacySafeGaEvents(commands);
});

test('failed, invalid, and honeypot submissions emit zero generate_lead events', async ({ page }) => {
  let formspreeRequests = 0;
  await page.route(FORM_ENDPOINT, async (route) => {
    formspreeRequests += 1;
    await route.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' });
  });
  await page.goto('/contact/');
  await acceptAnalytics(page);

  await clearDataLayer(page);
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(page.getByText('Please correct the highlighted fields')).toBeVisible();
  expect(eventCommands(await readDataLayer(page), 'generate_lead')).toHaveLength(0);
  expect(eventCommands(await readDataLayer(page), 'form_submission_accepted')).toHaveLength(0);
  expect(formspreeRequests).toBe(0);

  await clearDataLayer(page);
  await fillValidContactForm(page);
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(page.getByText("We couldn't confirm your request")).toBeVisible();
  expect(eventCommands(await readDataLayer(page), 'generate_lead')).toHaveLength(0);
  expect(eventCommands(await readDataLayer(page), 'form_submission_accepted')).toHaveLength(0);
  expect(formspreeRequests).toBe(1);

  await page.reload();
  await clearDataLayer(page);
  await fillValidContactForm(page);
  await page.locator('#bot-field').evaluate((input: HTMLInputElement) => {
    const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    valueSetter?.call(input, 'spam');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(page.getByText('Thanks for reaching out!')).toBeVisible();
  expect(eventCommands(await readDataLayer(page), 'generate_lead')).toHaveLength(0);
  expect(eventCommands(await readDataLayer(page), 'form_submission_accepted')).toHaveLength(0);
  expect(formspreeRequests).toBe(1);

  assertPrivacySafeGaEvents(await readDataLayer(page));
});

test('accepted receipts dedupe individually without dropping distinct rapid inquiries', async ({ page }) => {
  await page.goto('/contact/');
  await acceptAnalytics(page);
  await clearDataLayer(page);
  await page.evaluate(async () => {
    const modulePath = '/src/utils/googleAdsTracking.ts';
    const { trackFormSubmission } = await import(modulePath);
    const receipt = { eventId: crypto.randomUUID(), whichBestDescribesYou: 'Thinking about becoming a new patient' };
    trackFormSubmission('contact_form', receipt);
    trackFormSubmission('contact_form', receipt);
    trackFormSubmission('contact_form', { ...receipt, eventId: crypto.randomUUID() });
    trackFormSubmission('consultation_callback', { eventId: crypto.randomUUID() });
    trackFormSubmission('contact_form', { ...receipt, eventId: crypto.randomUUID(), isTest: true });
  });
  const commands = await readDataLayer(page);
  expect(eventCommands(commands, 'generate_lead')).toHaveLength(2);
  expect(eventCommands(commands, 'form_submission_accepted')).toHaveLength(3);
  expect(eventCommands(commands, 'form_submission_accepted').map(event => event[2]?.form_type)).toEqual([
    'website_contact', 'website_contact', 'callback_request',
  ]);
  assertPrivacySafeGaEvents(commands);
});

test('optional accepted-intake tracking failures cannot suppress the lead report', async ({ page }) => {
  await page.goto('/contact/');
  await acceptAnalytics(page);
  await clearDataLayer(page);
  await page.evaluate(async () => {
    const original = window.gtag!;
    window.gtag = (...args) => {
      if (args[0] === 'event' && args[1] === 'form_submission_accepted') throw new Error('Simulated optional event failure');
      original(...args);
    };
    const modulePath = '/src/utils/googleAdsTracking.ts';
    const { trackFormSubmission } = await import(modulePath);
    trackFormSubmission('contact_form', { eventId: crypto.randomUUID(), whichBestDescribesYou: 'Thinking about becoming a new patient' });
  });
  expect(eventCommands(await readDataLayer(page), 'generate_lead')).toHaveLength(1);
});

test('a marked QA session emits no intake or lead events after its query flag is removed', async ({ page }) => {
  await page.goto('/contact/?_codex_test=true');
  await acceptAnalytics(page);
  await clearDataLayer(page);
  await page.evaluate(async () => {
    const modulePath = '/src/utils/googleAdsTracking.ts';
    const { trackFormSubmission } = await import(modulePath);
    const receipt = () => ({ eventId: crypto.randomUUID(), whichBestDescribesYou: 'Thinking about becoming a new patient' });
    trackFormSubmission('contact_form', receipt());
    history.replaceState({}, '', '/contact/');
    trackFormSubmission('contact_form', receipt());
  });
  const commands = await readDataLayer(page);
  expect(eventCommands(commands, 'generate_lead')).toHaveLength(0);
  expect(eventCommands(commands, 'form_submission_accepted')).toHaveLength(0);
});

const hookVercelRecorder = async (page: Page) => {
  await page.evaluate(() => {
    const recorded: unknown[][] = [];
    (window as typeof window & { recordedVa?: unknown[][] }).recordedVa = recorded;
    window.va = (...args: unknown[]) => { recorded.push(args); };
  });
};

const vercelCtaEvents = async (page: Page) => page.evaluate(() => {
  const recorded = (window as typeof window & { recordedVa?: unknown[] }).recordedVa ?? [];
  return recorded.filter((entry) => {
    if (!Array.isArray(entry) || entry[0] !== 'event') return false;
    const payload = entry[1] as { name?: string } | undefined;
    return payload?.name === 'CTA Clicked';
  });
});

const clickInjectedCta = async (page: Page, source: string, destination: string) => {
  await page.evaluate(({ source: ctaSource, destination: href }) => {
    const link = document.createElement('a');
    link.href = href;
    link.dataset.analyticsAction = 'cta';
    link.dataset.analyticsSource = ctaSource;
    link.textContent = ctaSource;
    link.addEventListener('click', (event) => event.preventDefault());
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, { source, destination });
};

test('dedupes a double-clicked Vercel CTA', async ({ page }) => {
  await page.goto('/blog/the-shapes-and-styles-of-dental-veneers/');
  await acceptAnalytics(page);
  await hookVercelRecorder(page);
  const link = page.getByRole('link', { name: 'Explore veneer cases in the smile gallery', exact: true });
  await link.evaluate((anchor) => anchor.addEventListener('click', (event) => event.preventDefault()));
  await link.dblclick();
  expect(await vercelCtaEvents(page)).toHaveLength(1);
});

test('counts distinct Vercel CTAs, destinations, routes, and clicks 1.2s apart', async ({ page }) => {
  await page.goto('/blog/the-shapes-and-styles-of-dental-veneers/');
  await acceptAnalytics(page);
  await hookVercelRecorder(page);
  await clickInjectedCta(page, 'probe_alpha', '/smile-gallery/');
  await clickInjectedCta(page, 'probe_beta', '/smile-gallery/');
  await clickInjectedCta(page, 'probe_alpha', '/testimonials/');
  await page.waitForTimeout(1_200);
  await clickInjectedCta(page, 'probe_alpha', '/smile-gallery/');
  expect(await vercelCtaEvents(page)).toHaveLength(4);

  await page.evaluate(() => {
    history.pushState({}, '', '/contact/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await clickInjectedCta(page, 'probe_alpha', '/smile-gallery/');
  expect(await vercelCtaEvents(page)).toHaveLength(5);
});
});

test.describe('GA4 host gate', () => {
  test.beforeEach(async ({ page }) => {
    await blockAnalyticsVendors(page);
  });

  test('allowlist matches the inline snippet and rejects local/preview hosts', () => {
    expect(CANONICAL_ANALYTICS_HOSTS).toEqual([
      'exquisitedentistryla.com',
      'www.exquisitedentistryla.com',
    ]);

    const snippet = extractInlineGoogleTagSnippet();
    const hostCheckIndex = snippet.indexOf('var canonicalAnalyticsHost =');
    const firstGtagCall = snippet.search(/\bgtag\s*\(/);
    const configIds = [...snippet.matchAll(/gtag\('config', '([^']+)'/g)].map((match) => match[1]);

    expect(hostCheckIndex).toBeGreaterThanOrEqual(0);
    expect(firstGtagCall).toBeGreaterThan(hostCheckIndex);
    expect(snippet.indexOf('if (canonicalAnalyticsHost && !analyticsSuppressedPath)')).toBeLessThan(firstGtagCall);
    expect(snippet.indexOf("analyticsPath === '/lp/chatgpt'")).toBeLessThan(firstGtagCall);
    expect(configIds).toEqual(['G-1MZGF2XNB5', 'AW-11373090310']);
    expect(snippet).toContain('googletagmanager.com/gtag/js?id=G-1MZGF2XNB5');
    expect(snippet).toContain("analyticsHostname === 'exquisitedentistryla.com'");
    expect(snippet).toContain("analyticsHostname === 'www.exquisitedentistryla.com'");
    expect(snippet).toContain('__EXQUISITE_ANALYTICS_TEST_HOST__');

    for (const host of CANONICAL_ANALYTICS_HOSTS) {
      expect(isCanonicalAnalyticsHost(host)).toBe(true);
    }
    for (const host of LOCAL_AND_PREVIEW_ANALYTICS_HOSTS) {
      expect(isCanonicalAnalyticsHost(host)).toBe(false);
    }
    expect(isChatGptAdsLandingPath('/lp/chatgpt')).toBe(true);
    expect(isChatGptAdsLandingPath('/lp/chatgpt/')).toBe(true);
    expect(isChatGptAdsLandingPath('/contact/')).toBe(false);
  });

  test('localhost never queues gtag config/events or loads gtag.js', async ({ page }) => {
    const vendorRequests = collectProductionGoogleRequests(page);

    await page.goto('/');
    await acceptAnalytics(page);
    await page.goto('/schedule-consultation/');
    const phone = page.locator('a[data-analytics-source][href^="tel:"]').first();
    await phone.evaluate((anchor) => anchor.addEventListener('click', (event) => event.preventDefault()));
    await phone.click();

    const commands = await readDataLayer(page);
    expect(commands.filter((command) => command[0] === 'config')).toEqual([]);
    expect(commands.filter((command) => command[0] === 'consent')).toEqual([]);
    expect(eventCommands(commands)).toEqual([]);
    expect(await page.evaluate(() => typeof window.gtag)).toBe('undefined');
    expect(await page.locator('script[src*="gtag/js?id=G-1MZGF2XNB5"]').count()).toBe(0);
    await page.waitForTimeout(100);
    expect(vendorRequests).toEqual([]);
  });

  test('an injected gtag on localhost still receives no consent or events', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      window.dataLayer = [];
      window.gtag = (...args: unknown[]) => {
        window.dataLayer?.push(args);
      };
    });
    await acceptAnalytics(page);
    const phone = page.locator('a[href^="tel:"]').first();
    await phone.evaluate((anchor) => anchor.addEventListener('click', (event) => event.preventDefault()));
    await phone.click();

    const commands = await readDataLayer(page);
    expect(commands.filter((command) => command[0] === 'consent')).toEqual([]);
    expect(eventCommands(commands)).toEqual([]);
  });

  for (const hostname of ['branch-abc.vercel.app', 'preview.lovable.app'] as const) {
    test(`${hostname} never queues gtag config/events or loads gtag.js`, async ({ page }) => {
      const vendorRequests = collectProductionGoogleRequests(page);

      await installAnalyticsHostOverride(page, hostname);
      await page.goto('/');

      const commands = await readDataLayer(page);
      expect(commands.filter((command) => command[0] === 'config')).toEqual([]);
      expect(eventCommands(commands)).toEqual([]);
      expect(await page.evaluate(() => typeof window.gtag)).toBe('undefined');
      expect(await page.locator('script[src*="gtag/js?id=G-1MZGF2XNB5"]').count()).toBe(0);
      await page.waitForTimeout(100);
      expect(vendorRequests).toEqual([]);
    });
  }
});

test('US general-page default enables basic analytics without creating an advertising or visitor grant', async ({ page }) => {
  await installCanonicalAnalyticsHost(page);
  await blockAnalyticsVendors(page);
  let releaseRegion!: () => void;
  const regionPending = new Promise<void>(resolve => { releaseRegion = resolve; });
  await page.route('**/analytics-default.json', async route => {
    await regionPending;
    await route.fulfill({ json: {}, headers: { 'X-Exquisite-Basic-Analytics': 'on' } });
  });
  const regionRequested = page.waitForRequest('**/analytics-default.json');
  await page.goto('/about/', { waitUntil: 'domcontentloaded' });
  await regionRequested;
  await page.evaluate(async () => {
    const modulePath = '/src/utils/googleAnalytics.ts';
    const { trackGoogleFinancingEngagement } = await import(modulePath);
    trackGoogleFinancingEngagement({ action: 'widget_ready', ctaLocation: 'regional_check' });
  });
  releaseRegion();
  await expect.poll(() => page.evaluate(() => Boolean(window.__exquisiteBasicAnalytics))).toBe(true);
  const commands = await readDataLayer(page);
  expect(commands.filter(c => c[0] === 'config').map(c => c[1])).toEqual(['G-1MZGF2XNB5']);
  expect(eventCommands(commands).map(c => c[1])).toEqual(['page_view']);
  expect(eventCommands(commands)[0][2]?.send_to).toBe('G-1MZGF2XNB5');
  expect(commands.some(c => c[0] === 'consent' && c[1] === 'update' && c[2]?.analytics_storage === 'granted' && c[2]?.ad_storage === 'denied')).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('exquisite_analytics_consent_v2'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('exquisite_chatgpt_ads_measurement_consent_v2'))).toBeNull();
  await page.evaluate(() => history.pushState({}, '', '/contact/'));
  await expect(page).toHaveURL(/\/contact\/$/);
  await expect.poll(() => page.evaluate(() => Boolean(window.__exquisiteBasicAnalytics))).toBe(false);
});

test('regional defaults respect an existing decline, privacy signals and absent region', async ({ page }) => {
  await installCanonicalAnalyticsHost(page);
  await blockAnalyticsVendors(page);
  await page.route('**/analytics-default.json', route => route.fulfill({ json: {} }));
  await page.goto('/about/');
  await expect(page.getByRole('button', { name: 'Allow measurement' })).toBeVisible();
  expect(await page.evaluate(() => Boolean(window.__exquisiteBasicAnalytics))).toBe(false);
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  await page.route('**/analytics-default.json', route => route.fulfill({ json: {}, headers: { 'X-Exquisite-Basic-Analytics': 'on' } }));
  await page.reload();
  expect((await readDataLayer(page)).some(c => c[2]?.analytics_storage === 'granted')).toBe(false);
  await page.addInitScript(() => {
    localStorage.setItem('exquisite_analytics_consent_v2', 'granted');
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true });
  });
  await page.reload();
  expect((await readDataLayer(page)).some(c => c[2]?.analytics_storage === 'granted')).toBe(false);
});
