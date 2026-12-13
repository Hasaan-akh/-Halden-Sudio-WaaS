import { Container, Heading, Link, Section } from '@halden-studio/core';
import type {
  BusinessInfo,
  ContactInfo,
  ServiceArea,
  WebsiteConfig,
} from '@halden-studio/shared-types';

export interface SiteFooterProps {
  business: Pick<BusinessInfo, 'displayName' | 'legalName' | 'description' | 'licenseNumber'>;
  contact: Pick<ContactInfo, 'phone' | 'email' | 'address' | 'socialLinks'>;
  navigation: WebsiteConfig['navigation'];
  footer: WebsiteConfig['footer'];
  serviceAreas: ServiceArea[];
}

export function SiteFooter({
  business,
  contact,
  navigation,
  footer,
  serviceAreas,
}: SiteFooterProps) {
  const currentYear = new Date().getUTCFullYear();
  const copyrightOwner = footer.copyrightName ?? business.legalName;

  return (
    <Section
      as="section"
      spacing="md"
      surface="primary"
      aria-label="Website footer"
      className="border-t border-brand-border"
    >
      <footer>
        <Container size="wide">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-1">
              <Heading as="h2" size="lg" tone="inverse">
                {business.displayName}
              </Heading>
              <p className="mt-3 text-sm leading-[var(--hs-leading-normal)] opacity-85">
                {business.description}
              </p>
              {business.licenseNumber ? (
                <p className="mt-3 text-xs font-medium opacity-75">
                  License #{business.licenseNumber}
                </p>
              ) : null}
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider opacity-75">
                Navigation
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {navigation.items.map((item) => (
                  <li key={`${item.label}-${item.href}`}>
                    <Link
                      href={item.href}
                      external={item.external}
                      className="text-brand-on-primary no-underline opacity-90 hover:opacity-100 hover:underline"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider opacity-75">
                Contact
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                    className="text-brand-on-primary no-underline opacity-90 hover:opacity-100 hover:underline"
                  >
                    {contact.phone}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`mailto:${contact.email}`}
                    className="text-brand-on-primary no-underline opacity-90 hover:opacity-100 hover:underline"
                  >
                    {contact.email}
                  </Link>
                </li>
                {contact.address ? (
                  <li className="opacity-85">
                    {[
                      contact.address.street,
                      `${contact.address.city}, ${contact.address.state}${contact.address.postalCode ? ` ${contact.address.postalCode}` : ''}`,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </li>
                ) : null}
              </ul>

              {contact.socialLinks && contact.socialLinks.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-3 text-xs">
                  {contact.socialLinks.map((social) => (
                    <Link
                      key={social.url}
                      href={social.url}
                      external
                      className="text-brand-on-primary underline opacity-85 hover:opacity-100"
                    >
                      {social.label ?? social.platform}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            {footer.showServiceAreas && serviceAreas.length > 0 ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider opacity-75">
                  Service Areas
                </p>
                <ul className="mt-3 space-y-1.5 text-sm opacity-90">
                  {serviceAreas.map((area) => (
                    <li key={area.id}>
                      {area.name}
                      {area.stateOrRegion ? `, ${area.stateOrRegion}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 text-xs opacity-80 sm:flex-row sm:items-center sm:justify-between">
            <p>
              &copy; {currentYear} {copyrightOwner}. All rights reserved.
            </p>

            {footer.legalLinks && footer.legalLinks.length > 0 ? (
              <div className="flex flex-wrap gap-4">
                {footer.legalLinks.map((link) => (
                  <Link
                    key={`${link.label}-${link.href}`}
                    href={link.href}
                    external={link.external}
                    className="text-brand-on-primary no-underline hover:underline"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </Container>
      </footer>
    </Section>
  );
}
