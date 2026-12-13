import {
  Container,
  Heading,
  Link,
  Section,
  cn,
} from '@halden-studio/core';
import type { ActionLink, BusinessInfo, ImageAsset } from '@halden-studio/shared-types';
import type { LandscapingTrustSignals } from '../schema.js';

export interface LandscapingHeroSectionProps {
  business: Pick<BusinessInfo, 'displayName' | 'tagline' | 'establishedYear' | 'licenseNumber'>;
  headline: string;
  subheadline: string;
  primaryCta: ActionLink;
  secondaryCta?: ActionLink;
  heroImage?: ImageAsset;
  trustSignals?: Pick<
    LandscapingTrustSignals,
    'licensedAndInsured' | 'workersCompCovered' | 'yearsExperienceHighlight' | 'certifications'
  >;
  className?: string;
}

export function LandscapingHeroSection({
  business,
  headline,
  subheadline,
  primaryCta,
  secondaryCta,
  heroImage,
  trustSignals,
  className,
}: LandscapingHeroSectionProps) {
  const highlights: string[] = [];
  if (trustSignals?.licensedAndInsured) {
    highlights.push('Licensed & Insured');
  }
  if (trustSignals?.workersCompCovered) {
    highlights.push('Workers’ Comp Covered');
  }
  if (trustSignals?.yearsExperienceHighlight) {
    highlights.push(trustSignals.yearsExperienceHighlight);
  } else if (business.establishedYear) {
    highlights.push(`Serving Locally Since ${business.establishedYear}`);
  }
  if (business.licenseNumber) {
    highlights.push(`License #${business.licenseNumber}`);
  }

  return (
    <Section spacing="lg" surface="surface" className={cn('border-b border-brand-border', className)}>
      <Container size="wide">
        <div className={cn('grid gap-10 items-center', heroImage ? 'lg:grid-cols-12' : '')}>
          <div className={heroImage ? 'lg:col-span-7' : 'max-w-3xl'}>
            {business.tagline ? (
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-accent">
                {business.tagline}
              </p>
            ) : null}

            <Heading as="h1" size="display" className="mt-3">
              {headline}
            </Heading>

            <p className="mt-5 max-w-2xl text-lg leading-[var(--hs-leading-normal)] text-brand-muted">
              {subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={primaryCta.href}
                external={primaryCta.external}
                variant="button"
                buttonVariant="primary"
                buttonSize="lg"
              >
                {primaryCta.label}
              </Link>

              {secondaryCta ? (
                <Link
                  href={secondaryCta.href}
                  external={secondaryCta.external}
                  variant="button"
                  buttonVariant="outline"
                  buttonSize="lg"
                >
                  {secondaryCta.label}
                </Link>
              ) : null}
            </div>

            {highlights.length > 0 ? (
              <ul
                aria-label="Business credentials"
                className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-brand-border pt-6 text-sm font-medium text-brand-text"
              >
                {highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2 w-2 rounded-full bg-brand-accent"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {heroImage ? (
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-surface border border-brand-border bg-brand-background shadow-token-md">
                <img
                  src={heroImage.src}
                  alt={heroImage.alt}
                  width={heroImage.width}
                  height={heroImage.height}
                  className="h-full w-full object-cover"
                />
                {heroImage.caption ? (
                  <p className="border-t border-brand-border px-4 py-3 text-xs text-brand-muted">
                    {heroImage.caption}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}
