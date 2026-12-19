import { signalChatGptAdsLeadConfirmed } from '@/utils/chatgptAdsTracking';
import { createConfirmedSubmissionReporter } from '@/utils/confirmedSubmission';
import {
  trackContactFormSubmitted,
  trackContactMethodClick,
  trackConsultationIntent,
  trackCtaClick,
  isVercelTestTraffic,
} from '@/utils/vercelAnalytics';
import { SCHEDULE_CONSULTATION_PATH, SCHEDULING_URL } from '@/constants/urls';

const navigateToUrl = (url: string, target?: string) => {
  if (target === '_blank') {
    // With noopener a successful open can return null. Redirecting on null
    // would also replace the original page with a second copy of the form.
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  window.location.href = url;
};

const isSchedulingDestination = (url?: string) => {
  if (!url) return false;

  try {
    const parsed = new URL(url, window.location.origin);
    const schedulingHost = new URL(SCHEDULING_URL).hostname;
    return parsed.pathname.replace(/\/+$/, '/') === SCHEDULE_CONSULTATION_PATH
      || parsed.hostname === schedulingHost;
  } catch {
    return false;
  }
};

/** Track the actual intent represented by the destination, then navigate immediately. */
export function gtagSendEvent(url?: string, target?: string, source = 'schedule_link'): boolean {
  if (typeof window === 'undefined') return false;

  if (isSchedulingDestination(url)) {
    trackConsultationIntent({
      source,
      ctaText: 'Consultation booking',
      destination: url,
    });
  } else {
    trackCtaClick({
      source,
      ctaText: 'Marketing action',
      destination: url,
    });
  }

  if (url) navigateToUrl(url, target);
  return true;
}

export function trackPhoneClick(phoneNumber: string, source = 'phone_link'): void {
  trackContactMethodClick({ method: 'phone', source, destination: `tel:${phoneNumber}` });
}

export function trackSMSClick(phoneNumber: string, source = 'sms_link'): void {
  trackContactMethodClick({ method: 'sms', source, destination: `sms:${phoneNumber}` });
}

const reportConfirmedSubmission = createConfirmedSubmissionReporter();

/** Call only after the form endpoint has confirmed success, with its original receipt ID. */
export function trackFormSubmission(formType: string, additionalData?: Record<string, unknown>): void {
  if (additionalData?.isTest === true || isVercelTestTraffic()) return;
  const acquisitionLead = formType === 'chatgpt_ads_consultation'
    || (formType === 'contact_form'
      && additionalData?.whichBestDescribesYou === 'Thinking about becoming a new patient');
  const destinations = [() => trackContactFormSubmitted({
    acquisitionLead,
    form: formType,
    persona: typeof additionalData?.whichBestDescribesYou === 'string'
      ? additionalData.whichBestDescribesYou
      : undefined,
    hasPhone: Boolean(additionalData?.hasPhone),
  })];
  if (acquisitionLead) {
    destinations.push(() => {
      signalChatGptAdsLeadConfirmed(
        typeof additionalData?.eventId === 'string' ? additionalData.eventId : undefined,
        typeof additionalData?.openaiClickReference === 'string' ? additionalData.openaiClickReference : undefined,
        additionalData?.consentUpdatedAt === null || typeof additionalData?.consentUpdatedAt === 'string' ? additionalData.consentUpdatedAt : undefined,
      );
    });
  }
  reportConfirmedSubmission(additionalData?.eventId, destinations);
}

export function trackCTAClick(ctaType: string, ctaText: string): void {
  trackCtaClick({ source: ctaType, ctaText });
}

export function initializeGoogleAdsTracking(): void {
  if (typeof window === 'undefined') return;
  window.gtagSendEvent = gtagSendEvent;
}
