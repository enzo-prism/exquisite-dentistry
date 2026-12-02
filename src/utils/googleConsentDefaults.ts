/** Advertising storage stays denied in every region. */
export const DENIED_AD_CONSENT = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const;

/**
 * GDPR-style regions that keep analytics opt-in. CCPA (US/CA) is opt-out, so
 * every other region defaults analytics_storage to granted.
 * Keep this list in sync with the inline Google tag in index.html.
 */
export const GDPR_ANALYTICS_CONSENT_REGIONS = [
  'AT', 'BE', 'BG', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES',
  'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LI',
  'LT', 'LU', 'LV', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SE',
  'SI', 'SK',
] as const;

export type StoredAnalyticsConsent = 'granted' | 'denied';

type ConsentDefaultCommand = {
  analytics_storage: StoredAnalyticsConsent;
  ad_storage: 'denied';
  ad_user_data: 'denied';
  ad_personalization: 'denied';
  wait_for_update: 500;
  region?: string[];
};

const withDeniedAds = (
  analyticsStorage: StoredAnalyticsConsent,
  region?: readonly string[],
): ConsentDefaultCommand => ({
  analytics_storage: analyticsStorage,
  ...DENIED_AD_CONSENT,
  wait_for_update: 500,
  ...(region ? { region: [...region] } : {}),
});

/** Consent Mode defaults. A stored banner choice always wins over region. */
export const buildGoogleConsentDefaults = (
  storedConsent: string | null,
): ConsentDefaultCommand[] => {
  if (storedConsent === 'granted' || storedConsent === 'denied') {
    return [withDeniedAds(storedConsent)];
  }

  return [
    withDeniedAds('denied', GDPR_ANALYTICS_CONSENT_REGIONS),
    withDeniedAds('granted'),
  ];
};
