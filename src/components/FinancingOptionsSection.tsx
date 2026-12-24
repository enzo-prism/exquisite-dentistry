import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CreditCard, ShieldCheck, Sparkles } from 'lucide-react';

import CherryPaymentPlansWidget from '@/components/CherryPaymentPlansWidget';
import { Button } from '@/components/ui/button';
import {
  CHERRY_CREDIT_REPORTING_DISCLOSURE,
  CHERRY_CREDIT_SCORE_REASSURANCE,
  CHERRY_TERMS_REASSURANCE,
} from '@/constants/cherry';
import { INSURANCE_PATH, PAYMENT_PLANS_PATH, SCHEDULE_CONSULTATION_PATH } from '@/constants/urls';
import { INSURANCE_SERVICE_REASSURANCE } from '@/data/insurance';
import { useCherryWidgetRegistration } from '@/hooks/use-cherry-widget-registration';
import { cn } from '@/lib/utils';
import { normalizeInternalHref } from '@/utils/normalizeInternalHref';
import { trackConsultationIntent, trackFinancingEngagement } from '@/utils/vercelAnalytics';

interface FinancingOptionsSectionProps {
  eyebrow?: string;
  title?: string;
  description?: string;
  disclaimer?: string;
  primaryCtaText?: string;
  primaryCtaHref?: string;
  secondaryCtaText?: string;
  secondaryCtaHref?: string;
  showWidgetPreview?: boolean;
  className?: string;
}

const defaultHighlights = [
  {
    title: 'Understand the monthly cost',
    description: `${CHERRY_CREDIT_SCORE_REASSURANCE} Review possible monthly payment options before you decide whether now is the right time to move forward.`,
    Icon: CreditCard,
  },
  {
    title: 'Helpful for larger treatment plans',
    description: 'Use it for veneers, implants, Invisalign, whitening, or a broader smile plan when you want the financial side to feel clearer.',
    Icon: Sparkles,
  },
  {
    title: 'Choose your next step with confidence',
    description: 'If the numbers feel comfortable, you can book. If not, you can talk with our team first and keep planning at your pace.',
    Icon: CalendarClock,
  },
];

const renderAction = (
  href: string,
  label: string,
  variant: 'default' | 'outline',
  source: string,
) => {
  const normalizedHref = normalizeInternalHref(href);
  const handleClick = () => {
    trackFinancingEngagement({
      action: 'cta_clicked',
      source,
      ctaText: label,
      destination: normalizedHref,
    });

    if (normalizedHref === SCHEDULE_CONSULTATION_PATH) {
      trackConsultationIntent({
        source,
        ctaText: label,
        destination: normalizedHref,
      });
    }
  };

  if (href.startsWith('/')) {
    return (
      <Button asChild size="lg" variant={variant} className="h-auto min-h-11 whitespace-normal py-2.5 text-center">
        <Link to={normalizedHref} onClick={handleClick}>{label}</Link>
      </Button>
    );
  }

  return (
    <Button asChild size="lg" variant={variant} className="h-auto min-h-11 whitespace-normal py-2.5 text-center">
      <a
        href={href}
        target={href.startsWith('http') ? '_blank' : undefined}
        rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
      >
        {label}
      </a>
    </Button>
  );
};

const FinancingOptionsSection: React.FC<FinancingOptionsSectionProps> = ({
  eyebrow = 'Flexible Financing',
  title = 'See whether financing would make treatment feel easier to manage.',
  description = 'If cost is part of your decision, Cherry gives you a simple way to check possible monthly payment options for veneers, Invisalign, whitening, implants, and other treatment plans.',
  disclaimer = `You can use Cherry before or after a consultation. ${CHERRY_CREDIT_REPORTING_DISCLOSURE} Financing is optional. ${CHERRY_TERMS_REASSURANCE}`,
  primaryCtaText = 'View Payment Plans',
  primaryCtaHref = PAYMENT_PLANS_PATH,
  secondaryCtaText = 'Schedule Consultation',
  secondaryCtaHref = SCHEDULE_CONSULTATION_PATH,
  showWidgetPreview = false,
  className,
}) => {
  const [hasFinancingIntent, setHasFinancingIntent] = React.useState(false);
  useCherryWidgetRegistration({ enabled: hasFinancingIntent });
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const hasTrackedViewRef = React.useRef(false);

  React.useEffect(() => {
    if (hasFinancingIntent || typeof window === 'undefined') return;

    const enableWidget = () => setHasFinancingIntent(true);
    const handleScroll = () => {
      if (window.scrollY < 64) return;
      enableWidget();
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('pointerdown', enableWidget, { once: true, passive: true });
    document.addEventListener('keydown', enableWidget, { once: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('pointerdown', enableWidget);
      document.removeEventListener('keydown', enableWidget);
    };
  }, [hasFinancingIntent]);

  React.useEffect(() => {
    const section = sectionRef.current;
    if (!section || hasTrackedViewRef.current) return;

    const trackSectionView = () => {
      if (hasTrackedViewRef.current) return;
      hasTrackedViewRef.current = true;
      trackFinancingEngagement({
        action: 'section_viewed',
        source: 'financing_options_section',
        status: showWidgetPreview ? 'with_preview' : 'no_preview',
      });
    };

    if (typeof IntersectionObserver === 'undefined') {
      trackSectionView();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        trackSectionView();
        observer.disconnect();
      },
      { threshold: 0.35 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [showWidgetPreview]);

  return (
    <section ref={sectionRef} className={cn('py-16 md:py-20', className)}>
      <div className="container mx-auto px-4">
        <div
          className="relative overflow-hidden rounded-[2rem] border border-gold/20 bg-gradient-to-br from-white via-stone-50 to-white shadow-[0_30px_90px_-50px_rgba(0,0,0,0.45)]"
        >
          <div className="absolute inset-0">
            <div className="absolute left-[-12rem] top-[-12rem] h-[22rem] w-[22rem] bg-[radial-gradient(closest-side,hsl(var(--gold)/0.16),transparent)]" />
            <div className="absolute bottom-[-14rem] right-[-10rem] h-[24rem] w-[24rem] bg-[radial-gradient(closest-side,hsl(var(--primary)/0.10),transparent)]" />
          </div>

          <div className="relative grid grid-cols-[minmax(0,1fr)] gap-8 p-5 min-[400px]:p-8 md:p-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
            <div className="min-w-0 max-w-3xl">
              <p className="eyebrow">
                {eyebrow}
              </p>
              <h2 className="mt-4 text-[clamp(1.6rem,3.4vw,2.4rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">
                {title}
              </h2>
              <p className="mt-4 text-base leading-7 text-gray-600 md:text-lg md:leading-8">
                {description}
              </p>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                {disclaimer}
              </p>

              <div className="mt-6 rounded-xl border border-gold/20 bg-white/80 p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Insurance can be checked first.
                    </p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {INSURANCE_SERVICE_REASSURANCE}
                    </p>
                    <Link
                      to={INSURANCE_PATH}
                      className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-secondary underline underline-offset-4 hover:no-underline"
                    >
                      Check insurance accepted
                    </Link>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {renderAction(primaryCtaHref, primaryCtaText, 'default', 'financing_options_section_primary')}
                {secondaryCtaText && secondaryCtaHref
                  ? renderAction(secondaryCtaHref, secondaryCtaText, 'outline', 'financing_options_section_secondary')
                  : null}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-1">
              {defaultHighlights.map(({ title: highlightTitle, description: highlightDescription, Icon }) => (
                <div
                  key={highlightTitle}
                  className="rounded-2xl border border-gold/15 bg-white p-5 shadow-[0_24px_60px_-40px_rgba(23,18,10,0.35)]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/10 text-gold">
                    <Icon size={20} />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-ink">{highlightTitle}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{highlightDescription}</p>
                </div>
              ))}
            </div>
          </div>

          {showWidgetPreview ? (
            <div className="relative border-t border-border/70 bg-white/80 px-8 py-8 md:px-10 md:py-10">
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
                <div className="min-w-0 max-w-3xl">
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-secondary">
                    A Simple Way To Check
                  </p>
                  <h3 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
                    Use Cherry only if it helps you decide.
                  </h3>
                  <p className="mt-4 text-base leading-7 text-muted-foreground">
                    We keep the treatment page simple and let the Cherry financing button do the
                    heavy lifting. If you want to check payment options, use Cherry when it appears
                    on the page. {CHERRY_CREDIT_REPORTING_DISCLOSURE} If you would rather keep
                    reading or book first, you can do that without stopping.
                  </p>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    {renderAction(primaryCtaHref, primaryCtaText, 'default', 'financing_preview_primary')}
                    {secondaryCtaText && secondaryCtaHref
                      ? renderAction(secondaryCtaHref, secondaryCtaText, 'outline', 'financing_preview_secondary')
                      : null}
                  </div>
                </div>

                <div className="min-w-0">
                  <CherryPaymentPlansWidget
                    variant="preview"
                    className="border-gold/15 shadow-[0_24px_72px_-40px_rgba(0,0,0,0.35)]"
                  />
                </div>
              </div>
            </div>
          ) : null}

        </div>
      </div>
    </section>
  );
};

export default FinancingOptionsSection;
