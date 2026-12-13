import { Container, Link } from '@halden-studio/core';
import type { BusinessInfo, ContactInfo, WebsiteConfig } from '@halden-studio/shared-types';
import { MobileNavigation } from './MobileNavigation';

export interface SiteHeaderProps {
  business: Pick<BusinessInfo, 'displayName' | 'logo'>;
  contact: Pick<ContactInfo, 'phone'>;
  navigation: WebsiteConfig['navigation'];
}

export function SiteHeader({ business, contact, navigation }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-brand-border bg-brand-background/95 backdrop-blur">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-control focus:bg-brand-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-on-primary"
      >
        Skip to content
      </a>

      <Container size="wide" className="relative">
        <div className="flex min-h-16 items-center justify-between gap-6 py-3">
          <Link
            href="/"
            variant="nav"
            className="flex shrink-0 items-center gap-3 text-lg font-bold tracking-tight"
          >
            {business.logo ? (
              <img
                src={business.logo.src}
                alt={business.logo.alt}
                width={business.logo.width ?? 160}
                height={business.logo.height ?? 40}
                className="h-9 w-auto"
              />
            ) : (
              <span>{business.displayName}</span>
            )}
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            <ul className="flex items-center gap-6">
              {navigation.items.map((item) => (
                <li key={`${item.label}-${item.href}`} className="group relative">
                  <Link
                    href={item.href}
                    external={item.external}
                    variant="nav"
                    className="text-sm"
                  >
                    {item.label}
                  </Link>

                  {item.children && item.children.length > 0 ? (
                    <ul className="invisible absolute left-0 top-full z-40 mt-2 min-w-48 rounded-surface border border-brand-border bg-brand-background p-2 opacity-0 shadow-token-md transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                      {item.children.map((child) => (
                        <li key={`${child.label}-${child.href}`}>
                          <Link
                            href={child.href}
                            external={child.external}
                            variant="nav"
                            className="block rounded-control px-3 py-2 text-sm hover:bg-brand-surface"
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-4 border-l border-brand-border pl-5">
              <Link
                href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                variant="muted"
                className="hidden text-sm font-medium no-underline lg:inline-block"
              >
                {contact.phone}
              </Link>

              {navigation.primaryCta ? (
                <Link
                  href={navigation.primaryCta.href}
                  external={navigation.primaryCta.external}
                  variant="button"
                  buttonVariant="primary"
                  buttonSize="sm"
                >
                  {navigation.primaryCta.label}
                </Link>
              ) : null}
            </div>
          </nav>

          <MobileNavigation
            items={navigation.items}
            primaryCta={navigation.primaryCta}
            phone={contact.phone}
          />
        </div>
      </Container>
    </header>
  );
}
