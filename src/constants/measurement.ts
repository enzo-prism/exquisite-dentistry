/** Fixed layout labels only. Never derive analytics dimensions from form answers. */
export type AnalyticsFormType = 'consultation_request' | 'website_contact' | 'callback_request' | 'website_other';

export const ANALYTICS_FORM_KEYS = [
  'contact',
  'insurance_benefits',
  'consultation_callback',
  'chatgpt_ads_consultation',
  'veneers_contact',
  'veneers_subscription',
] as const;

export type AnalyticsFormKey = (typeof ANALYTICS_FORM_KEYS)[number];

const FORM_KEY_BY_INTERNAL_NAME: Record<string, AnalyticsFormKey> = {
  contact: 'contact',
  contact_form: 'contact',
  insurance_benefits: 'insurance_benefits',
  insurance_benefits_request: 'insurance_benefits',
  consultation_callback: 'consultation_callback',
  chatgpt_ads_consultation: 'chatgpt_ads_consultation',
  veneers_contact: 'veneers_contact',
  veneers_subscription: 'veneers_subscription',
};

/** Allowlisted Formspree form_key. Unknown names are omitted, never forwarded raw. */
export const getAnalyticsFormKey = (form: string): AnalyticsFormKey | undefined => (
  FORM_KEY_BY_INTERNAL_NAME[form]
);

export const getAnalyticsFormType = (form: string): AnalyticsFormType => (
  form === 'chatgpt_ads_consultation' ? 'consultation_request'
    : form === 'contact_form' || form === 'veneers_contact' ? 'website_contact'
      : form === 'consultation_callback' ? 'callback_request' : 'website_other'
);
