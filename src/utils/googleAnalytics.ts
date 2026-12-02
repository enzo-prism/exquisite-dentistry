import { isSiteAnalyticsAllowed } from '@/utils/analyticsHost';
import type { AnalyticsFormKey, AnalyticsFormType } from '@/constants/measurement';
import { DENIED_AD_CONSENT } from '@/utils/googleConsentDefaults';

export const ANALYTICS_CONSENT_STORAGE_KEY = 'exquisite_analytics_consent_v2';
export const ANALYTICS_PREFERENCES_EVENT = 'exquisite:open-analytics-preferences';
export const ANALYTICS_CONSENT_CHANGED_EVENT = 'exquisite:analytics-consent-changed';

export type AnalyticsConsent = 'granted' | 'denied' | null;

type SafeEventValue = string | number | boolean;
type SafeEventParameters = Record<string, SafeEventValue | undefined>;

const MAX_DIMENSION_LENGTH = 64;
const EMAIL_LIKE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_LIKE = /(?:\+?\d[\s().-]*){7,}/;
const recentEvents = new Map<string, number>();
let memoryConsent: AnalyticsConsent = null;
let useMemoryConsent = false;
// The main document owns its first view. Legacy documents start in React.
let lastPageViewLocation = typeof window !== 'undefined' ? window.__exquisiteLandingViewLocation : undefined;
let currentPageReferrer: string | undefined;

const normalizePath = (pathname: string) => {
  const path = pathname || '/';
  return path === '/' ? '/' : path.replace(/\/+$/, '') || '/';
};

const sanitizePath = (pathname: string) => {
  let decodedPath = pathname;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    // The encoded path is still checked below and normalized if decoding fails.
  }

  if (EMAIL_LIKE.test(decodedPath) || PHONE_LIKE.test(decodedPath)) return '/redacted';
  return normalizePath(pathname);
};

const normalizeDimension = (value: string, fallback: string) => {
  if (EMAIL_LIKE.test(value) || PHONE_LIKE.test(value)) return fallback;
  const normalized = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, MAX_DIMENSION_LENGTH);

  return normalized || fallback;
};

const sanitizeLocation = (value: string) => {
  if (!value.trim()) return undefined;

  try {
    const url = new URL(value, window.location.origin);
    return `${url.origin}${sanitizePath(url.pathname)}`;
  } catch {
    return undefined;
  }
};

const getPageLocation = () => sanitizeLocation(window.location.href) ?? window.location.origin;

const getCampaignPageLocation = (base: string) => {
  const url = new URL(base);
  const source = new URLSearchParams(window.location.search);
  for (const key of ['utm_id', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'fbclid']) {
    const value = source.get(key);
    if (value && value.length <= 120 && !value.includes('@') && !PHONE_LIKE.test(value)) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
};

const canUseGoogleTag = () => (
  typeof window !== 'undefined'
  && typeof window.gtag === 'function'
  && isSiteAnalyticsAllowed()
);

const applyAnalyticsStorageUpdate = (consent: Exclude<AnalyticsConsent, null>) => {
  if (!canUseGoogleTag()) return;
  window.gtag?.('consent', 'update', {
    analytics_storage: consent,
    ...DENIED_AD_CONSENT,
  });
};

export const syncAnalyticsConsentFromStorage = () => {
  memoryConsent = null;
  useMemoryConsent = false;
  const consent = getAnalyticsConsent();
  // A missing stored choice must not overwrite region-aware Consent Mode defaults.
  if (consent) applyAnalyticsStorageUpdate(consent);
  window.dispatchEvent(new CustomEvent(ANALYTICS_CONSENT_CHANGED_EVENT, { detail: consent }));
};

const sendEvent = (eventName: string, parameters: SafeEventParameters) => {
  if (!canUseGoogleTag() || typeof window.gtag !== 'function') return false;

  // The tag config pins page_location to the document landing URL.
  // Supply the actual route on SPA interactions and accepted form receipts.
  const location = getPageLocation();
  const referrer = location === lastPageViewLocation ? currentPageReferrer : lastPageViewLocation;
  const contextualParameters: SafeEventParameters = {
    page_location: location,
    page_referrer: referrer ?? sanitizeLocation(document.referrer),
    ...parameters,
  };
  const cleanParameters = Object.fromEntries(
    Object.entries(contextualParameters).filter(([, value]) => value !== undefined),
  );

  window.gtag('event', eventName, cleanParameters);
  return true;
};

const sendDedupedEvent = (
  eventName: string,
  parameters: SafeEventParameters,
  dedupeKey: string,
  windowMs = 1_000,
) => {
  const now = Date.now();
  const previous = recentEvents.get(dedupeKey);
  if (previous !== undefined && now - previous < windowMs) return false;
  if (!sendEvent(eventName, parameters)) return false;
  recentEvents.set(dedupeKey, now);

  if (recentEvents.size > 100) {
    for (const [key, timestamp] of recentEvents) {
      if (now - timestamp >= windowMs) recentEvents.delete(key);
    }
  }

  return true;
};

export const getAnalyticsConsent = (): AnalyticsConsent => {
  if (typeof window === 'undefined') return null;

  if (useMemoryConsent) return memoryConsent;
  try {
    const stored = window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY);
    return stored === 'granted' || stored === 'denied' ? stored : null;
  } catch {
    return memoryConsent;
  }
};

export const updateAnalyticsConsent = (consent: Exclude<AnalyticsConsent, null>) => {
  if (typeof window === 'undefined') return;

  memoryConsent = consent;
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, consent);
    useMemoryConsent = false;
  } catch {
    useMemoryConsent = true;
  }

  applyAnalyticsStorageUpdate(consent);

  window.dispatchEvent(new CustomEvent(ANALYTICS_CONSENT_CHANGED_EVENT, { detail: consent }));
  return !useMemoryConsent;
};

export const openAnalyticsPreferences = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(ANALYTICS_PREFERENCES_EVENT));
};

export const trackPageView = ({
  pathname,
  title,
}: {
  pathname: string;
  title: string;
}) => {
  if (typeof window === 'undefined') return false;

  const pagePath = sanitizePath(pathname);
  const pageLocation = sanitizeLocation(`${window.location.origin}${pagePath}`);
  if (!pageLocation || lastPageViewLocation === pageLocation) return false;

  const initialReferrer = lastPageViewLocation ?? sanitizeLocation(document.referrer);

  const sent = sendEvent('page_view', {
    page_location: lastPageViewLocation
      ? pageLocation : getCampaignPageLocation(pageLocation),
    page_path: pagePath,
    page_title: title.slice(0, 100),
    page_referrer: initialReferrer,
  });
  if (sent) {
    lastPageViewLocation = pageLocation;
    currentPageReferrer = initialReferrer;
  }
  return sent;
};

export const trackGenerateLead = ({
  formType,
  formKey,
  ctaLocation,
}: {
  formType: AnalyticsFormType;
  formKey?: AnalyticsFormKey;
  ctaLocation?: string;
}) => sendEvent(
  'generate_lead',
  {
    form_type: formType,
    form_key: formKey,
    interaction_method: 'form',
    cta_location: normalizeDimension(ctaLocation ?? window.location.pathname, 'unknown'),
  },
);

/** Provider-accepted intake, including non-acquisition requests. Never a booking. */
export const trackGoogleFormAccepted = ({ formType, formKey, ctaLocation }: {
  formType: AnalyticsFormType;
  formKey?: AnalyticsFormKey;
  ctaLocation: string;
}) => sendEvent('form_submission_accepted', {
  form_type: formType,
  form_key: formKey,
  interaction_method: 'form',
  cta_location: normalizeDimension(ctaLocation, 'unknown'),
});

export const trackGoogleContactClick = ({
  method,
  ctaLocation,
}: {
  method: 'phone' | 'sms' | 'directions' | 'email' | 'social';
  ctaLocation: string;
}) => sendDedupedEvent(
  'contact_click',
  {
    interaction_method: method,
    cta_location: normalizeDimension(ctaLocation, 'unknown'),
  },
  `contact|${method}|${ctaLocation}`,
);

export const trackScheduleClick = ({
  ctaLocation,
}: {
  ctaLocation: string;
}) => sendDedupedEvent(
  'schedule_click',
  {
    interaction_method: 'schedule',
    cta_location: normalizeDimension(ctaLocation, 'unknown'),
  },
  `schedule|${ctaLocation}|${window.location.pathname}`,
);

export const trackGoogleCtaClick = ({
  ctaType,
  ctaLocation,
}: {
  ctaType: string;
  ctaLocation: string;
}) => sendDedupedEvent(
  'cta_click',
  {
    cta_type: normalizeDimension(ctaType, 'site_cta'),
    cta_location: normalizeDimension(ctaLocation, 'unknown'),
  },
  `cta|${ctaType}|${ctaLocation}`,
);

export const trackGoogleFinancingEngagement = ({
  action,
  ctaLocation,
}: {
  action: string;
  ctaLocation: string;
}) => sendDedupedEvent(
  'financing_engagement',
  {
    action: normalizeDimension(action, 'interaction'),
    cta_location: normalizeDimension(ctaLocation, 'unknown'),
  },
  `financing|${action}|${ctaLocation}`,
);

export const trackGoogleVideoEngagement = ({
  action,
  videoType,
  ctaLocation,
}: {
  action: 'start' | 'complete';
  videoType: string;
  ctaLocation: string;
}) => sendDedupedEvent(
  action === 'start' ? 'video_start' : 'video_complete',
  {
    video_type: normalizeDimension(videoType, 'site_video'),
    cta_location: normalizeDimension(ctaLocation, 'unknown'),
  },
  `video|${action}|${videoType}|${ctaLocation}`,
);
