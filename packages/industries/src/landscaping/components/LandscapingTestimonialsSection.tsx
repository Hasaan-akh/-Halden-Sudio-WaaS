import { Container, Heading, Section } from '@halden-studio/core';
import type { TestimonialItem } from '@halden-studio/shared-types';
import type { LandscapingTestimonialsConfig } from '../schema.js';

export interface LandscapingTestimonialsSectionProps {
  id?: string;
  testimonials: TestimonialItem[];
  config: LandscapingTestimonialsConfig;
  className?: string;
}

export function LandscapingTestimonialsSection({
  id = 'testimonials',
  testimonials,
  config,
  className,
}: LandscapingTestimonialsSectionProps) {
  if (testimonials.length === 0 && !config.aggregateRating) {
    return null;
  }

  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <Heading as="h2" size="xl">
              {config.sectionTitle}
            </Heading>
            <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
              {config.sectionSubtitle}
            </p>
          </div>

          {config.aggregateRating ? (
            <div className="rounded-surface border border-brand-border bg-brand-surface px-5 py-3 shadow-token-sm">
              <p className="text-lg font-bold text-brand-text">
                {config.aggregateRating.averageRating.toFixed(1)} / 5.0
              </p>
              <p className="text-xs text-brand-muted">
                Based on {config.aggregateRating.reviewCount} {config.aggregateRating.sourceLabel}
              </p>
            </div>
          ) : null}
        </div>

        {testimonials.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((review) => (
              <blockquote
                key={review.id}
                className="flex flex-col justify-between rounded-surface border border-brand-border bg-brand-surface p-6 shadow-token-sm"
              >
                <div>
                  {review.rating ? (
                    <p
                      aria-label={`Rated ${review.rating} out of 5 stars`}
                      className="text-sm font-semibold text-brand-accent"
                    >
                      {'★'.repeat(review.rating)}
                      {'☆'.repeat(Math.max(0, 5 - review.rating))}
                    </p>
                  ) : null}
                  <p className="mt-3 text-sm leading-[var(--hs-leading-normal)] text-brand-text">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                </div>

                <footer className="mt-5 border-t border-brand-border pt-4 text-xs text-brand-muted">
                  <p className="font-semibold text-brand-text">{review.authorName}</p>
                  <p className="mt-0.5">
                    {[review.authorLocation, review.serviceTitle, review.source]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        ) : null}
      </Container>
    </Section>
  );
}
