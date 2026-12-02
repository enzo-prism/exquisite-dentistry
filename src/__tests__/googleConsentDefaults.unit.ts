import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  buildGoogleConsentDefaults,
  GDPR_ANALYTICS_CONSENT_REGIONS,
} from '../utils/googleConsentDefaults';

const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');

test('a stored banner choice is the only consent default', () => {
  for (const stored of ['granted', 'denied'] as const) {
    const defaults = buildGoogleConsentDefaults(stored);
    assert.equal(defaults.length, 1);
    assert.equal(defaults[0].analytics_storage, stored);
    assert.equal(defaults[0].ad_storage, 'denied');
    assert.equal(defaults[0].ad_user_data, 'denied');
    assert.equal(defaults[0].ad_personalization, 'denied');
    assert.equal(defaults[0].wait_for_update, 500);
    assert.equal(defaults[0].region, undefined);
  }
});

test('first visits default analytics granted except in GDPR-style regions', () => {
  const defaults = buildGoogleConsentDefaults(null);
  assert.equal(defaults.length, 2);
  assert.deepEqual(defaults[0].region, [...GDPR_ANALYTICS_CONSENT_REGIONS]);
  assert.equal(defaults[0].analytics_storage, 'denied');
  assert.equal(defaults[1].analytics_storage, 'granted');
  assert.equal(defaults[1].region, undefined);
  assert.equal(defaults[1].ad_storage, 'denied');
});

test('inline Google tag keeps the same GDPR region list', () => {
  const match = indexHtml.match(/var restrictedAnalyticsRegions = \[([\s\S]*?)\];/);
  assert.ok(match?.[1], 'index.html is missing restrictedAnalyticsRegions');
  const regions = [...match[1].matchAll(/'([A-Z]{2})'/g)].map((entry) => entry[1]);
  assert.deepEqual(regions, [...GDPR_ANALYTICS_CONSENT_REGIONS]);
  assert.match(indexHtml, /analytics_storage: 'granted'/);
  assert.match(indexHtml, /region: restrictedAnalyticsRegions/);
});
