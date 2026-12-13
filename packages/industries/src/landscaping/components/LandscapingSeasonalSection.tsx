import { Container, Heading, Section } from '@halden-studio/core';
import type { LandscapingSeason, LandscapingSeasonalHighlight } from '../schema.js';

export interface LandscapingSeasonalSectionProps {
  id?: string;
  highlights: LandscapingSeasonalHighlight[];
  title?: string;
  subtitle?: string;
  className?: string;
}

const SEASON_LABELS: Record<LandscapingSeason, string> = {
  spring: 'Spring',
  summer: 'Summer',
  fall: 'Fall',
  winter: 'Winter',
};

export function LandscapingSeasonalSection({
  id = 'seasonal-care',
  highlights,
  title = 'Four-Season Landscape Care',
  subtitle = 'Proactive turf, planting, and property prep timed to each season.',
  className,
}: LandscapingSeasonalSectionProps) {
  if (highlights.length === 0) {
    return null;
  }

  return (
    <Section id={id} spacing="md" surface="surface" className={className}>
      <Container size="wide">
        <div className="max-w-2xl">
          <Heading as="h2" size="xl">
            {title}
          </Heading>
          <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
            {subtitle}
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((item) => (
            <article
              key={`${item.season}-${item.title}`}
              className="rounded-surface border border-brand-border bg-brand-background p-5 shadow-token-sm"
            >
              <span className="inline-block rounded-control bg-brand-surface px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-brand-accent">
                {SEASON_LABELS[item.season]}
              </span>
              <Heading as="h3" size="md" className="mt-3">
                {item.title}
              </Heading>
              <p className="mt-2 text-sm leading-[var(--hs-leading-normal)] text-brand-muted">
                {item.summary}
              </p>
              <ul className="mt-4 space-y-1 border-t border-brand-border pt-3 text-xs font-medium text-brand-text">
                {item.recommendedServices.map((service) => (
                  <li key={service}>• {service}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}
