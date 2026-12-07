import { useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { normalizeTrackedRoute, sanitizeTrackedUrl, getVercelAnalyticsUrl, isVercelTestTraffic } from "@/utils/vercelAnalytics";
import { initializeUTMTracking } from "@/utils/utmTracking";
import GlobalIntentTracking from "@/components/GlobalIntentTracking";
import { useEffect, useState } from "react";
import { isSiteAnalyticsAllowed, isChatGptAdsLandingPath } from "@/utils/analyticsHost";
import {
  ANALYTICS_CONSENT_CHANGED_EVENT,
  ANALYTICS_CONSENT_STORAGE_KEY,
  syncAnalyticsConsentFromStorage,
  effectiveAnalyticsConsent,
  applyRegionalAnalyticsDefault,
  trackPageView,
} from "@/utils/googleAnalytics";

const RouteAwareObservability = () => {
  const { pathname, search } = useLocation();
  const trackedRoute = normalizeTrackedRoute(pathname);
  // Preserve explicit QA exclusion even on routes that load no site analytics.
  const testTraffic = isVercelTestTraffic();
  const trackedUrl = new URL(getVercelAnalyticsUrl(`${window.location.origin}${pathname}${search}`));
  // The SDK treats `path` as a pathname, so queries here become encoded path
  // text. Restore safe campaign queries on the full URL in beforeSend instead.
  const trackedPath = trackedUrl.pathname;
  const [optionalAnalyticsAllowed, setOptionalAnalyticsAllowed] = useState(
    () => effectiveAnalyticsConsent() === 'granted' && isSiteAnalyticsAllowed(),
  );

  useEffect(() => {
    initializeUTMTracking();
  }, [pathname, search]);

  useEffect(() => {
    const handleConsentChange = () => {
      setOptionalAnalyticsAllowed(effectiveAnalyticsConsent() === 'granted' && isSiteAnalyticsAllowed());
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === ANALYTICS_CONSENT_STORAGE_KEY) {
        syncAnalyticsConsentFromStorage();
        if (effectiveAnalyticsConsent() === 'denied') window.location.reload();
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener(ANALYTICS_CONSENT_CHANGED_EVENT, handleConsentChange);
    void applyRegionalAnalyticsDefault();
    const restore = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload(); };
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(ANALYTICS_CONSENT_CHANGED_EVENT, handleConsentChange);
    };
  }, []);

  useEffect(() => {
    let sent = false;
    let settleTimeout = 0;

    const send = () => {
      if (sent) return;
      sent = true;
      trackPageView({ pathname, title: document.title });
    };

    const scheduleAfterTitleSettles = () => {
      window.clearTimeout(settleTimeout);
      settleTimeout = window.setTimeout(send, 50);
    };

    const titleObserver = new MutationObserver(scheduleAfterTitleSettles);
    titleObserver.observe(document.head, { childList: true, subtree: true, characterData: true });
    const fallback = window.setTimeout(send, 1_000);

    return () => {
      titleObserver.disconnect();
      window.clearTimeout(settleTimeout);
      window.clearTimeout(fallback);
    };
  }, [pathname]);

  return (
    <>
      {!isChatGptAdsLandingPath(pathname) && <GlobalIntentTracking />}
      {optionalAnalyticsAllowed && !testTraffic && (
        <>
          <Analytics
            mode={import.meta.env.PROD ? "production" : "development"}
            route={trackedRoute}
            path={trackedPath}
            beforeSend={(event) => (
              effectiveAnalyticsConsent() !== 'granted' || isVercelTestTraffic()
                ? null
                : { ...event, url: getVercelAnalyticsUrl(event.url) }
            )}
          />
          <SpeedInsights
            route={trackedRoute}
            sampleRate={1}
            beforeSend={(event) => (
              effectiveAnalyticsConsent() !== 'granted' || isVercelTestTraffic()
                ? null
                : { ...event, url: sanitizeTrackedUrl(event.url) }
            )}
          />
        </>
      )}
    </>
  );
};

export default RouteAwareObservability;
