import { hasPrerenderedSchema } from '@/utils/prerenderSchema';
import React from 'react';
import { Helmet } from 'react-helmet-async';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQStructuredDataProps {
  // readonly so pages can pass their `as const` FAQ data modules directly.
  faqs: readonly FAQItem[];
  about?: string;
}

const FAQStructuredData: React.FC<FAQStructuredDataProps> = ({ 
  faqs, 
  about = 'Cosmetic Dentistry Services' 
}) => {
  if (hasPrerenderedSchema('FAQPage')) return null;

  const faqData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    about: {
      '@type': 'Thing',
      name: about
    },
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer
      }
    })),
    provider: {
      '@id': 'https://exquisitedentistryla.com/#business'
    }
  };

  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(faqData)}</script>
    </Helmet>
  );
};

export default FAQStructuredData;