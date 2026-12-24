
import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import { SCHEDULE_CONSULTATION_PATH } from '@/constants/urls';
import { normalizeInternalHref } from '@/utils/normalizeInternalHref';
import { trackConsultationIntent, trackCtaClick } from '@/utils/vercelAnalytics';

const DEFAULT_PRIMARY_CTA_HREF = SCHEDULE_CONSULTATION_PATH;

interface CtaButtonsProps {
  primaryCta?: {
    text: string;
    href?: string;
    onClick?: () => void;
    target?: string;
    rel?: string;
    className?: string;
  };
  secondaryCta?: {
    text: string;
    href?: string;
    onClick?: () => void;
    target?: string;
    rel?: string;
  };
  isMobile?: boolean;
}

const HeroCtaButtons: React.FC<CtaButtonsProps> = ({
  primaryCta,
  secondaryCta,
  isMobile = false
}) => {
  // Always use the lg size (h-11 = 44px) so the primary CTA meets the 44px
  // touch-target guideline on mobile, not the 40px "default".
  const buttonSize = "lg";
  const containerClass = isMobile ? "flex w-full flex-col gap-3 sm:w-auto sm:flex-row" : "flex flex-wrap items-center gap-3";
  const primaryButtonClass = isMobile ? "w-full min-w-0 sm:w-auto" : "";
  const mobileButtonClass = isMobile
    ? "h-auto min-h-12 min-w-0 w-full whitespace-normal [overflow-wrap:anywhere] px-3 py-3 min-[360px]:px-4 text-center text-[15px] font-semibold"
    : "h-12 px-7 text-[15px] font-semibold tracking-[0.01em]";

  const trackHeroCta = (source: string, ctaText: string, destination?: string) => {
    const normalizedDestination = destination ? normalizeInternalHref(destination) : undefined;

    trackCtaClick({
      source,
      ctaText,
      destination: normalizedDestination,
    });

    if (normalizedDestination === SCHEDULE_CONSULTATION_PATH) {
      trackConsultationIntent({
        source,
        ctaText,
        destination: normalizedDestination,
      });
    }
  };

  const handleHashClick = (
    hash: string,
    ctaText: string,
    source: string,
  ) => (event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    event.preventDefault();
    trackHeroCta(source, ctaText, hash);

    const targetId = hash.replace('#', '');
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderPrimaryButton = () => {
    if (!primaryCta) return null;

    const hasCustomHref = typeof primaryCta.href === 'string' && primaryCta.href.trim().length > 0;
    const shouldRenderStandaloneButton = Boolean(primaryCta.onClick && !hasCustomHref);
    const buttonHref = hasCustomHref ? primaryCta.href! : DEFAULT_PRIMARY_CTA_HREF;
    const normalizedHref = normalizeInternalHref(buttonHref);
    const isHashLink = buttonHref.startsWith('#');

    if (shouldRenderStandaloneButton) {
      return (
        <div className={primaryButtonClass}>
          <Button
            variant="default"
            size={buttonSize}
            onClick={() => {
              trackHeroCta('hero_primary_button', primaryCta.text);
              primaryCta.onClick?.();
            }}
            type="button"
            className={`group ${mobileButtonClass} ${primaryCta.className ?? ''}`}
          >
            {primaryCta.text}
            <ArrowRight
              size={16}
              className="ml-0 min-[360px]:ml-2 transition-transform duration-300 ease-out motion-reduce:transform-none group-hover:translate-x-1.5"
            />
          </Button>
        </div>
      );
    }

    if (isHashLink) {
      return (
        <div className={primaryButtonClass}>
          <Button
            asChild
            variant="default"
            size={buttonSize}
            className={`group ${mobileButtonClass} ${primaryCta.className ?? ''}`}
          >
            <a href={buttonHref} onClick={handleHashClick(buttonHref, primaryCta.text, 'hero_primary_button')}>
              {primaryCta.text}
              <ArrowRight
                size={16}
                className="ml-0 min-[360px]:ml-2 transition-transform duration-300 ease-out motion-reduce:transform-none group-hover:translate-x-1.5"
              />
            </a>
          </Button>
        </div>
      );
    }

    // If it's an external link or scheduling URL
    if (buttonHref.startsWith('http')) {
      return (
        <div className={primaryButtonClass}>
          <Button
            asChild
            variant="default"
            size={buttonSize}
            className={`group ${mobileButtonClass} ${primaryCta.className ?? ''}`}
          >
            <a
              href={normalizedHref}
              target={primaryCta.target || "_blank"}
              rel={primaryCta.rel || "noopener noreferrer"}
              onClick={() => trackHeroCta('hero_primary_button', primaryCta.text, normalizedHref)}
            >
              {primaryCta.text}
              <ArrowRight
                size={16}
                className="ml-0 min-[360px]:ml-2 transition-transform duration-300 ease-out motion-reduce:transform-none group-hover:translate-x-1.5"
              />
            </a>
          </Button>
        </div>
      );
    }

    // For internal routes
    return (
      <div className={primaryButtonClass}>
        <Button
          asChild
          variant="default"
          size={buttonSize}
          className={`group ${mobileButtonClass} ${primaryCta.className ?? ''}`}
        >
          <Link
            to={normalizedHref}
            onClick={() => trackHeroCta('hero_primary_button', primaryCta.text, normalizedHref)}
          >
            {primaryCta.text}
            <ArrowRight
              size={16}
              className="ml-0 min-[360px]:ml-2 transition-transform duration-300 ease-out motion-reduce:transform-none group-hover:translate-x-1.5"
            />
          </Link>
        </Button>
      </div>
    );
  };

  return (
    <div className={containerClass}>
      {renderPrimaryButton()}
      {secondaryCta && (() => {
        const hasHref = typeof secondaryCta.href === 'string' && secondaryCta.href.trim().length > 0;
        const shouldRenderStandaloneButton = Boolean(secondaryCta.onClick && !hasHref);
        const buttonHref = hasHref ? secondaryCta.href! : undefined;
        const normalizedHref = buttonHref ? normalizeInternalHref(buttonHref) : undefined;
        const wrapperClass = isMobile ? "w-full sm:w-auto" : "";
        const isHashLink = buttonHref?.startsWith('#');

        if (shouldRenderStandaloneButton) {
          return (
            <div className={wrapperClass}>
              <Button
                variant="glass"
                size={buttonSize}
                className={`group ${mobileButtonClass}`}
                onClick={() => {
                  trackHeroCta('hero_secondary_button', secondaryCta.text);
                  secondaryCta.onClick?.();
                }}
                type="button"
              >
                {secondaryCta.text}
                <ArrowRight
                  size={16}
                  className="ml-0 min-[360px]:ml-2 transition-transform duration-300 ease-out motion-reduce:transform-none group-hover:translate-x-1.5"
                />
              </Button>
            </div>
          );
        }

        if (!buttonHref) {
          return null;
        }

        if (isHashLink) {
          return (
            <div className={wrapperClass}>
              <Button
                asChild
                variant="glass"
                size={buttonSize}
                className={`group ${mobileButtonClass}`}
              >
                <a href={buttonHref} onClick={handleHashClick(buttonHref, secondaryCta.text, 'hero_secondary_button')}>
                  {secondaryCta.text}
                  <ArrowRight
                    size={16}
                    className="ml-0 min-[360px]:ml-2 transition-transform duration-300 ease-out motion-reduce:transform-none group-hover:translate-x-1.5"
                  />
                </a>
              </Button>
            </div>
          );
        }

        if (buttonHref.startsWith('http')) {
          return (
            <div className={wrapperClass}>
              <Button
                asChild
                variant="glass"
                size={buttonSize}
                className={`group ${mobileButtonClass}`}
              >
                <a
                  href={normalizedHref}
                  target={secondaryCta.target || "_blank"}
                  rel={secondaryCta.rel || "noopener noreferrer"}
                  onClick={() => trackHeroCta('hero_secondary_button', secondaryCta.text, normalizedHref)}
                >
                  {secondaryCta.text}
                  <ArrowRight
                    size={16}
                    className="ml-0 min-[360px]:ml-2 transition-transform duration-300 ease-out motion-reduce:transform-none group-hover:translate-x-1.5"
                  />
                </a>
              </Button>
            </div>
          );
        }

        return (
          <div className={wrapperClass}>
            <Button
              asChild
              variant="glass"
              size={buttonSize}
              className={`group ${mobileButtonClass}`}
            >
              <Link
                to={normalizedHref ?? buttonHref}
                onClick={() => trackHeroCta('hero_secondary_button', secondaryCta.text, normalizedHref ?? buttonHref)}
              >
                {secondaryCta.text}
                <ArrowRight
                  size={16}
                  className="ml-0 min-[360px]:ml-2 transition-transform duration-300 ease-out motion-reduce:transform-none group-hover:translate-x-1.5"
                />
              </Link>
            </Button>
          </div>
        );
      })()}
    </div>
  );
};

export default HeroCtaButtons;
