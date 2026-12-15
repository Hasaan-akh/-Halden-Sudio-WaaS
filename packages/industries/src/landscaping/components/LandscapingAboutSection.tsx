import {
  Container,
  Heading,
  Link,
  Section,
} from '@halden-studio/core';
import type { AboutSectionConfig, BusinessInfo } from '@halden-studio/shared-types';
import type { LandscapingTrustSignals } from '../schema.js';

export interface LandscapingAboutSectionProps {
  id?: string;
  business: Pick<BusinessInfo, 'displayName' | 'establishedYear' | 'licenseNumber'>;
  about?: AboutSectionConfig;
  trustSignals: LandscapingTrustSignals;
  ctaHref?: string;
  className?: string;
}

export function LandscapingAboutSection({
  id = 'about',
  business,
  about,
  trustSignals,
  ctaHref = '#estimate',
  className,
}: LandscapingAboutSectionProps) {
  const heading = about?.heading ?? `About ${business.displayName}`;
  const story =
    about?.story ??
    `${business.displayName} serves homeowners and commercial properties with reliable landscaping maintenance, outdoor living construction, and clear written estimates.`;
  const highlights =
    about?.highlights && about.highlights.length > 0
      ? about.highlights
      : trustSignals.guarantees;
  const teamPhotos = about?.teamPhotos ?? [];

  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <Heading as="h2" size="xl">
              {heading}
            </Heading>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-brand-muted">
              {business.establishedYear ? (
                <span>Established {business.establishedYear}</span>
              ) : null}
              {business.establishedYear && business.licenseNumber ? (
                <span aria-hidden="true">·</span>
              ) : null}
              {business.licenseNumber ? (
                <span>License #{business.licenseNumber}</span>
              ) : null}
              {trustSignals.licensedAndInsured ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Licensed &amp; Insured</span>
                </>
              ) : null}
            </div>

            <p className="mt-5 whitespace-pre-line text-base leading-[var(--hs-leading-relaxed)] text-brand-text">
              {story}
            </p>

            {highlights.length > 0 ? (
              <ul className="mt-6 space-y-2 border-t border-brand-border pt-5 text-sm text-brand-text">
                {highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-brand-accent"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-7">
              <Link href={ctaHref} variant="button" buttonVariant="primary" buttonSize="md">
                Request a Free Estimate
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            {teamPhotos.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {teamPhotos.map((photo, index) => (
                  <figure
                    key={`${photo.src}-${index}`}
                    className="overflow-hidden rounded-surface border border-brand-border bg-brand-surface"
                  >
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      width={photo.width ?? 800}
                      height={photo.height ?? 560}
                      className="h-56 w-full object-cover"
                    />
                    {photo.caption ? (
                      <figcaption className="px-4 py-2.5 text-xs text-brand-muted">
                        {photo.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ))}
              </div>
            ) : (
              <div className="rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h3" size="md">
                  Credentials &amp; Standards
                </Heading>
                <dl className="mt-4 space-y-3 text-sm">
                  {trustSignals.yearsExperienceHighlight ? (
                    <div>
                      <dt className="text-xs font-medium text-brand-muted">Experience</dt>
                      <dd className="mt-0.5 font-medium text-brand-text">
                        {trustSignals.yearsExperienceHighlight}
                      </dd>
                    </div>
                  ) : null}
                  {trustSignals.certifications.length > 0 ? (
                    <div>
                      <dt className="text-xs font-medium text-brand-muted">Certifications</dt>
                      <dd className="mt-1 space-y-1 text-brand-text">
                        {trustSignals.certifications.map((cert) => (
                          <div key={cert}>{cert}</div>
                        ))}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
}
