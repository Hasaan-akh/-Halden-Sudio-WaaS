import { Container, Heading, Section } from '@halden-studio/core';
import type { BusinessInfo } from '@halden-studio/shared-types';
import type { LandscapingTrustSignals } from '../schema.js';

export interface LandscapingTrustBarSectionProps {
  id?: string;
  business: Pick<BusinessInfo, 'displayName' | 'establishedYear' | 'licenseNumber'>;
  trustSignals: LandscapingTrustSignals;
  className?: string;
}

export function LandscapingTrustBarSection({
  id = 'credentials',
  business,
  trustSignals,
  className,
}: LandscapingTrustBarSectionProps) {
  const credentials: string[] = [];

  if (trustSignals.licensedAndInsured) {
    credentials.push(trustSignals.licenseLabel ?? 'Licensed & Insured');
  }
  if (business.licenseNumber) {
    credentials.push(`License #${business.licenseNumber}`);
  }
  if (trustSignals.bonded) {
    credentials.push('Bonded Crews');
  }
  if (trustSignals.workersCompCovered) {
    credentials.push('Workers’ Compensation Coverage');
  }
  if (trustSignals.yearsExperienceHighlight) {
    credentials.push(trustSignals.yearsExperienceHighlight);
  } else if (business.establishedYear) {
    credentials.push(`Established ${business.establishedYear}`);
  }

  return (
    <Section id={id} spacing="sm" surface="primary" className={className}>
      <Container size="wide">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Heading as="h2" size="lg" tone="inverse">
              {trustSignals.sectionTitle}
            </Heading>
            {credentials.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {credentials.map((credential) => (
                  <span
                    key={credential}
                    className="rounded-control border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-brand-on-primary"
                  >
                    {credential}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          {(trustSignals.certifications.length > 0 || trustSignals.guarantees.length > 0) ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
              {trustSignals.certifications.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
                    Credentials
                  </p>
                  <ul className="mt-1.5 space-y-1 text-sm">
                    {trustSignals.certifications.map((cert) => (
                      <li key={cert}>• {cert}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {trustSignals.guarantees.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
                    Service Guarantees
                  </p>
                  <ul className="mt-1.5 space-y-1 text-sm">
                    {trustSignals.guarantees.map((guarantee) => (
                      <li key={guarantee}>• {guarantee}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {trustSignals.badges.length > 0 ? (
          <div className="mt-6 grid gap-3 border-t border-white/15 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            {trustSignals.badges.map((badge) => (
              <div
                key={badge.id}
                className="rounded-control border border-white/20 bg-white/5 px-4 py-3"
              >
                <p className="text-sm font-semibold">{badge.label}</p>
                {badge.detail ? (
                  <p className="mt-1 text-xs opacity-85">{badge.detail}</p>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </Container>
    </Section>
  );
}
