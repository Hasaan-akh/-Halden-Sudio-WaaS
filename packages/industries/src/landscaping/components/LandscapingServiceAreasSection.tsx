import { Container, Heading, Section, cn } from '@halden-studio/core';
import type { ServiceArea } from '@halden-studio/shared-types';
import type { LandscapingServiceAreasConfig } from '../schema.js';

export interface LandscapingServiceAreasSectionProps {
  id?: string;
  serviceAreas: ServiceArea[];
  config: LandscapingServiceAreasConfig;
  className?: string;
}

export function LandscapingServiceAreasSection({
  id = 'service-areas',
  serviceAreas,
  config,
  className,
}: LandscapingServiceAreasSectionProps) {
  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <Heading as="h2" size="xl">
              {config.sectionTitle}
            </Heading>
            <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
              {config.sectionSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {config.primaryMetroLabel ? (
              <span className="rounded-control border border-brand-border bg-brand-surface px-3 py-1.5 text-xs font-medium text-brand-text">
                Metro: {config.primaryMetroLabel}
              </span>
            ) : null}
            {config.coverageRadiusMiles ? (
              <span className="rounded-control border border-brand-border bg-brand-surface px-3 py-1.5 text-xs font-medium text-brand-text">
                {config.coverageRadiusMiles}-Mile Radius
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {serviceAreas.map((area) => (
            <article
              key={area.id}
              className={cn(
                'rounded-surface border border-brand-border bg-brand-surface p-5 shadow-token-sm',
                area.isPrimary && 'border-brand-accent'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Heading as="h3" size="md">
                  {area.name}
                  {area.stateOrRegion ? `, ${area.stateOrRegion}` : ''}
                </Heading>
                {area.isPrimary ? (
                  <span className="rounded-control bg-brand-accent px-2.5 py-0.5 text-xs font-semibold text-brand-on-accent">
                    Primary
                  </span>
                ) : null}
              </div>

              {area.description ? (
                <p className="mt-2 text-sm text-brand-muted">{area.description}</p>
              ) : null}

              {area.postalCodes && area.postalCodes.length > 0 ? (
                <p className="mt-3 text-xs text-brand-muted">
                  ZIP Codes: <span className="text-brand-text">{area.postalCodes.join(', ')}</span>
                </p>
              ) : null}
            </article>
          ))}
        </div>

        {(config.countyCoverage.length > 0 ||
          config.climateZoneOrHardinessNote ||
          config.travelFeePolicy) ? (
          <div className="mt-8 grid gap-4 rounded-surface border border-brand-border bg-brand-surface p-5 text-sm md:grid-cols-3">
            {config.countyCoverage.length > 0 ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Counties Served
                </p>
                <p className="mt-1 font-medium text-brand-text">
                  {config.countyCoverage.join(', ')}
                </p>
              </div>
            ) : null}

            {config.climateZoneOrHardinessNote ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Regional Turf &amp; Planting Focus
                </p>
                <p className="mt-1 text-brand-text">{config.climateZoneOrHardinessNote}</p>
              </div>
            ) : null}

            {config.travelFeePolicy ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Dispatch &amp; Coverage Note
                </p>
                <p className="mt-1 text-brand-text">{config.travelFeePolicy}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Container>
    </Section>
  );
}
