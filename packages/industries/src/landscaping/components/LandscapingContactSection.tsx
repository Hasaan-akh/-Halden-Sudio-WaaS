import {
  Container,
  Heading,
  Link,
  Section,
} from '@halden-studio/core';
import type {
  BusinessInfo,
  ContactInfo,
  ServiceArea,
} from '@halden-studio/shared-types';

export interface LandscapingContactSectionProps {
  id?: string;
  business: Pick<BusinessInfo, 'displayName' | 'licenseNumber'>;
  contact: Omit<ContactInfo, 'leadRouting'>;
  serviceAreas: ServiceArea[];
  estimateHref?: string;
  className?: string;
}

export function LandscapingContactSection({
  id = 'contact',
  business,
  contact,
  serviceAreas,
  estimateHref = '/estimate',
  className,
}: LandscapingContactSectionProps) {
  const leadHandling = contact.leadHandling;
  const whatsappDigits = leadHandling?.whatsappNumber?.replace(/\D/g, '');
  const showWhatsAppDirect =
    Boolean(whatsappDigits) &&
    (leadHandling?.mode === 'whatsapp' || leadHandling?.mode === 'both');

  return (
    <Section id={id} spacing="md" surface="default" className={className}>
      <Container size="wide">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Heading as="h2" size="xl">
              Contact {business.displayName}
            </Heading>
            <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
              Reach our local office directly by phone, email, or schedule an on-site property estimate.
            </p>

            <div className="mt-6 space-y-5 rounded-surface border border-brand-border bg-brand-surface p-6">
              <div>
                <p className="text-xs font-medium text-brand-muted">Phone</p>
                <Link
                  href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                  variant="default"
                  className="mt-1 inline-block text-lg font-semibold"
                >
                  {contact.phone}
                </Link>
              </div>

              <div>
                <p className="text-xs font-medium text-brand-muted">Email</p>
                <Link
                  href={`mailto:${contact.email}`}
                  variant="default"
                  className="mt-1 inline-block text-sm font-medium"
                >
                  {contact.email}
                </Link>
              </div>

              {contact.address ? (
                <div>
                  <p className="text-xs font-medium text-brand-muted">Office Address</p>
                  <p className="mt-1 text-sm text-brand-text">
                    {[
                      contact.address.street,
                      `${contact.address.city}, ${contact.address.state}${contact.address.postalCode ? ` ${contact.address.postalCode}` : ''}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              ) : null}

              {business.licenseNumber ? (
                <div>
                  <p className="text-xs font-medium text-brand-muted">License</p>
                  <p className="mt-1 text-sm text-brand-text">#{business.licenseNumber}</p>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href={estimateHref}
                  variant="button"
                  buttonVariant="primary"
                  buttonSize="md"
                >
                  Request an Estimate
                </Link>
                {showWhatsAppDirect && whatsappDigits ? (
                  <Link
                    href={`https://wa.me/${whatsappDigits}`}
                    external
                    variant="button"
                    buttonVariant="outline"
                    buttonSize="md"
                  >
                    Message on WhatsApp
                  </Link>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            {contact.hours.length > 0 ? (
              <div className="rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h3" size="md">
                  Hours of Operation
                </Heading>
                <ul className="mt-4 divide-y divide-brand-border text-sm">
                  {contact.hours.map((entry) => (
                    <li
                      key={entry.day}
                      className="flex items-center justify-between py-2.5 capitalize"
                    >
                      <span className="font-medium text-brand-text">{entry.day}</span>
                      <span className="tabular-nums text-brand-muted">
                        {entry.closed ? 'Closed' : `${entry.open} – ${entry.close}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {serviceAreas.length > 0 ? (
              <div className="rounded-surface border border-brand-border bg-brand-surface p-6">
                <Heading as="h3" size="md">
                  Primary Service Areas
                </Heading>
                <p className="mt-2 text-sm text-brand-muted">
                  {serviceAreas
                    .map((area) =>
                      area.stateOrRegion ? `${area.name}, ${area.stateOrRegion}` : area.name
                    )
                    .join(' · ')}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}
