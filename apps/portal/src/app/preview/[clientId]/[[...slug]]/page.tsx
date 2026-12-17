import { cookies, headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container, Heading, Link as CoreLink, Section, ThemeProvider } from '@halden-studio/core';
import {
  BusinessAboutSection,
  BusinessAppBlueprintSection,
  BusinessAreasSection,
  BusinessContactSection,
  BusinessCustomBlocksSection,
  BusinessFaqSection,
  BusinessGallerySection,
  BusinessHeroSection,
  BusinessOfferingDetailSection,
  BusinessOfferingsSection,
  BusinessPricingSection,
  BusinessStatsSection,
  BusinessTestimonialsSection,
  BusinessTrustBarSection,
  isLandscapingIndustryConfig,
  LandscapingAboutSection,
  LandscapingContactSection,
  LandscapingGallerySection,
  LandscapingHeroSection,
  LandscapingSeasonalSection,
  LandscapingServiceAreasSection,
  LandscapingServiceDetailSection,
  LandscapingServicesSection,
  LandscapingTestimonialsSection,
  LandscapingTrustBarSection,
} from '@halden-studio/industries';
import { PreviewEstimateSection } from '@/components/PreviewEstimateSection';
import { requireAdminRequest } from '@/lib/auth';
import {
  resolvePreviewRoute,
  rewriteAssetSrcForPreview,
  rewriteHrefForPreview,
  rewriteNavigationForPreview,
} from '@/lib/preview';
import { createPortalStorage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function ClientPreviewPage({
  params,
}: {
  params: Promise<{ clientId: string; slug?: string[] }>;
}) {
  const cookieStore = await cookies();
  const headerList = await headers();
  const host = headerList.get('host') ?? 'localhost:3000';
  const proto = headerList.get('x-forwarded-proto') ?? 'http';
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${encodeURIComponent(c.value)}`)
    .join('; ');

  const storage = createPortalStorage();
  const syntheticReq = new Request(`${proto}://${host}/preview`, {
    headers: cookieHeader ? { cookie: cookieHeader } : {},
  });
  const auth = await requireAdminRequest(syntheticReq, storage);
  if (auth instanceof Response) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f5] px-4">
        <div className="max-w-md rounded-xl border border-[#e4e7ec] bg-white p-8 text-center">
          <h1 className="text-lg font-semibold text-[#14171a]">
            Administrator Sign-In Required
          </h1>
          <p className="mt-2 text-sm text-[#525c68]">
            Client previews are private and accessible only to authenticated Halden Studio administrators.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-lg bg-[#1b4332] px-4 py-2 text-sm font-semibold text-white"
          >
            Go to Portal Sign In
          </Link>
        </div>
      </div>
    );
  }

  const { clientId, slug = [] } = await params;
  const bundle = await storage.getClient(clientId);
  if (!bundle) {
    notFound();
  }

  const { config } = bundle;
  const route = resolvePreviewRoute(config, slug);
  if (!route) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f5] px-4">
        <div className="max-w-md rounded-xl border border-[#e4e7ec] bg-white p-8 text-center">
          <h1 className="text-lg font-semibold text-[#14171a]">Route Not Configured</h1>
          <p className="mt-2 text-sm text-[#525c68]">
            The path &ldquo;/{slug.join('/')}&rdquo; is not enabled in {config.business.displayName}&rsquo;s website structure.
          </p>
          <Link
            href={`/preview/${clientId}`}
            className="mt-5 inline-flex rounded-lg bg-[#1b4332] px-4 py-2 text-sm font-semibold text-white"
          >
            Return to Home Preview
          </Link>
        </div>
      </div>
    );
  }

  const isLandscaping = isLandscapingIndustryConfig(config);
  const { leadRouting: _leadRouting, ...publicContact } = config.contact;
  const isMulti = config.website.structure?.mode === 'multi-page';
  const servicesPage = config.website.structure?.pages.find(
    (page) => page.enabled && page.key === 'services'
  );
  const servicesBaseRoute = servicesPage?.path && servicesPage.path !== '/' ? servicesPage.path : '/services';
  const serviceDetailBasePath =
    isMulti && config.website.structure?.generateServiceDetailPages !== false
      ? rewriteHrefForPreview(clientId, servicesBaseRoute)
      : undefined;
  const estimateHref = rewriteHrefForPreview(
    clientId,
    isMulti ? '/estimate' : '#estimate'
  );
  const rewrittenNav = rewriteNavigationForPreview(clientId, config.website.navigation);

  const rewrittenLogo = config.business.logo
    ? {
        ...config.business.logo,
        src: rewriteAssetSrcForPreview(clientId, config.business.logo.src),
      }
    : undefined;

  const rewrittenHero = config.website.sections.hero
    ? {
        ...config.website.sections.hero,
        primaryCta: {
          ...config.website.sections.hero.primaryCta,
          href: rewriteHrefForPreview(
            clientId,
            config.website.sections.hero.primaryCta.href
          ),
        },
        secondaryCta: config.website.sections.hero.secondaryCta
          ? {
              ...config.website.sections.hero.secondaryCta,
              href: rewriteHrefForPreview(
                clientId,
                config.website.sections.hero.secondaryCta.href
              ),
            }
          : undefined,
        backgroundImage: config.website.sections.hero.backgroundImage
          ? {
              ...config.website.sections.hero.backgroundImage,
              src: rewriteAssetSrcForPreview(
                clientId,
                config.website.sections.hero.backgroundImage.src
              ),
            }
          : undefined,
      }
    : undefined;

  const rewrittenGallery = config.gallery.map((item) => ({
    ...item,
    image: {
      ...item.image,
      src: rewriteAssetSrcForPreview(clientId, item.image.src),
    },
    beforeImage: item.beforeImage
      ? {
          ...item.beforeImage,
          src: rewriteAssetSrcForPreview(clientId, item.beforeImage.src),
        }
      : undefined,
  }));

  const rewrittenAbout = config.website.sections.about
    ? {
        ...config.website.sections.about,
        teamPhotos: config.website.sections.about.teamPhotos?.map((photo) => ({
          ...photo,
          src: rewriteAssetSrcForPreview(clientId, photo.src),
        })),
      }
    : undefined;

  const rewrittenServices = config.services.map((service) => ({
    ...service,
    image: service.image
      ? {
          ...service.image,
          src: rewriteAssetSrcForPreview(clientId, service.image.src),
        }
      : undefined,
    cta: service.cta
      ? {
          ...service.cta,
          href: rewriteHrefForPreview(clientId, service.cta.href),
        }
      : undefined,
  }));

  const rewrittenCustomBlocks = config.website.sections.customBlocks?.map((block) => ({
    ...block,
    image: block.image
      ? {
          ...block.image,
          src: rewriteAssetSrcForPreview(clientId, block.image.src),
        }
      : undefined,
    cta: block.cta
      ? {
          ...block.cta,
          href: rewriteHrefForPreview(clientId, block.cta.href),
        }
      : undefined,
  }));

  return (
    <ThemeProvider theme={config.branding}>
      <div className="flex min-h-screen flex-col bg-brand-background font-body text-brand-text">
        <header className="sticky top-0 z-30 border-b border-brand-border bg-brand-background/95 backdrop-blur">
          <Container size="wide">
            <div className="flex min-h-16 items-center justify-between gap-6 py-3">
              <CoreLink
                href={`/preview/${clientId}`}
                variant="nav"
                className="flex shrink-0 items-center gap-3 text-lg font-bold tracking-tight"
              >
                {rewrittenLogo ? (
                  <img
                    src={rewrittenLogo.src}
                    alt={rewrittenLogo.alt}
                    width={rewrittenLogo.width ?? 160}
                    height={rewrittenLogo.height ?? 40}
                    className="h-9 w-auto"
                  />
                ) : (
                  <span>{config.business.displayName}</span>
                )}
              </CoreLink>

              <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
                <ul className="flex items-center gap-6">
                  {rewrittenNav.items.map((item) => (
                    <li key={`${item.label}-${item.href}`}>
                      <CoreLink
                        href={item.href}
                        external={item.external}
                        variant="nav"
                        className="text-sm"
                      >
                        {item.label}
                      </CoreLink>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center gap-4 border-l border-brand-border pl-5">
                  <CoreLink
                    href={`tel:${publicContact.phone.replace(/[^+\d]/g, '')}`}
                    variant="muted"
                    className="hidden text-sm font-medium no-underline lg:inline-block"
                  >
                    {publicContact.phone}
                  </CoreLink>
                  {rewrittenNav.primaryCta ? (
                    <CoreLink
                      href={rewrittenNav.primaryCta.href}
                      variant="button"
                      buttonVariant="primary"
                      buttonSize="sm"
                    >
                      {rewrittenNav.primaryCta.label}
                    </CoreLink>
                  ) : null}
                </div>
              </nav>
            </div>
          </Container>
        </header>

        <main className="flex-1">
          {route.kind === 'service-detail' ? (
            <>
              {isLandscaping ? (
                <LandscapingServiceDetailSection
                  service={
                    rewrittenServices.find((s) => s.id === route.service.id) ??
                    route.service
                  }
                  otherServices={rewrittenServices.filter((s) => s.id !== route.service.id)}
                  serviceAreas={config.serviceAreas}
                  servicesIndexHref={rewriteHrefForPreview(clientId, servicesBaseRoute)}
                  estimateHref={estimateHref}
                  serviceBasePath={rewriteHrefForPreview(clientId, servicesBaseRoute)}
                />
              ) : (
                <BusinessOfferingDetailSection
                  service={
                    rewrittenServices.find((s) => s.id === route.service.id) ??
                    route.service
                  }
                  otherServices={rewrittenServices.filter((s) => s.id !== route.service.id)}
                  serviceAreas={config.serviceAreas}
                  servicesIndexHref={rewriteHrefForPreview(clientId, servicesBaseRoute)}
                  inquiryHref={estimateHref}
                  serviceBasePath={rewriteHrefForPreview(clientId, servicesBaseRoute)}
                />
              )}
              {config.website.features.enableLeadForm ? (
                <PreviewEstimateSection
                  businessName={config.business.displayName}
                  contact={publicContact}
                  conversion={isLandscaping ? config.industryConfig.conversion : undefined}
                  services={rewrittenServices}
                  inquiryConfig={config.website.sections.inquiryConfig}
                />
              ) : null}
            </>
          ) : (
            route.sections.map((section, idx) => {
              switch (section) {
                case 'hero':
                  if (!rewrittenHero) return null;
                  return isLandscaping ? (
                    <LandscapingHeroSection
                      key={`${section}-${idx}`}
                      business={config.business}
                      headline={rewrittenHero.headline}
                      subheadline={rewrittenHero.subheadline}
                      primaryCta={rewrittenHero.primaryCta}
                      secondaryCta={rewrittenHero.secondaryCta}
                      heroImage={rewrittenHero.backgroundImage}
                      trustSignals={config.industryConfig.trustSignals}
                    />
                  ) : (
                    <BusinessHeroSection
                      key={`${section}-${idx}`}
                      business={config.business}
                      headline={rewrittenHero.headline}
                      subheadline={rewrittenHero.subheadline}
                      primaryCta={rewrittenHero.primaryCta}
                      secondaryCta={rewrittenHero.secondaryCta}
                      heroImage={rewrittenHero.backgroundImage}
                    />
                  );
                case 'trustSignals':
                  return isLandscaping ? (
                    <LandscapingTrustBarSection
                      key={`${section}-${idx}`}
                      business={config.business}
                      trustSignals={config.industryConfig.trustSignals}
                    />
                  ) : (
                    <BusinessTrustBarSection
                      key={`${section}-${idx}`}
                      config={config.website.sections.trustBar}
                    />
                  );
                case 'stats':
                  return (
                    <BusinessStatsSection
                      key={`${section}-${idx}`}
                      config={config.website.sections.stats}
                    />
                  );
                case 'about':
                  return isLandscaping ? (
                    <LandscapingAboutSection
                      key={`${section}-${idx}`}
                      business={config.business}
                      about={rewrittenAbout}
                      trustSignals={config.industryConfig.trustSignals}
                      ctaHref={estimateHref}
                    />
                  ) : (
                    <BusinessAboutSection
                      key={`${section}-${idx}`}
                      about={rewrittenAbout}
                      businessName={config.business.displayName}
                    />
                  );
                case 'services':
                  return isLandscaping ? (
                    <LandscapingServicesSection
                      key={`${section}-${idx}`}
                      services={rewrittenServices}
                      config={config.industryConfig.services}
                      serviceDetailBasePath={serviceDetailBasePath}
                    />
                  ) : (
                    <BusinessOfferingsSection
                      key={`${section}-${idx}`}
                      services={rewrittenServices}
                      config={config.website.sections.offeringsConfig}
                      serviceDetailBasePath={serviceDetailBasePath}
                    />
                  );
                case 'pricing':
                  return (
                    <BusinessPricingSection
                      key={`${section}-${idx}`}
                      config={config.website.sections.pricing}
                    />
                  );
                case 'seasonal':
                  return isLandscaping ? (
                    <LandscapingSeasonalSection
                      key={`${section}-${idx}`}
                      highlights={config.industryConfig.services.seasonalHighlights}
                    />
                  ) : null;
                case 'gallery':
                  if (!config.website.features.enableGallery) return null;
                  return isLandscaping ? (
                    <LandscapingGallerySection
                      key={`${section}-${idx}`}
                      gallery={rewrittenGallery}
                      config={config.industryConfig.gallery}
                    />
                  ) : (
                    <BusinessGallerySection
                      key={`${section}-${idx}`}
                      items={rewrittenGallery}
                      config={config.website.sections.galleryConfig}
                    />
                  );
                case 'serviceAreas':
                  return isLandscaping ? (
                    <LandscapingServiceAreasSection
                      key={`${section}-${idx}`}
                      serviceAreas={config.serviceAreas}
                      config={config.industryConfig.serviceAreas}
                    />
                  ) : (
                    <BusinessAreasSection
                      key={`${section}-${idx}`}
                      serviceAreas={config.serviceAreas}
                      config={config.website.sections.areasConfig}
                    />
                  );
                case 'testimonials':
                  if (!config.website.features.enableTestimonials) return null;
                  return isLandscaping ? (
                    <LandscapingTestimonialsSection
                      key={`${section}-${idx}`}
                      testimonials={config.testimonials}
                      config={config.industryConfig.testimonials}
                    />
                  ) : (
                    <BusinessTestimonialsSection
                      key={`${section}-${idx}`}
                      testimonials={config.testimonials}
                      config={config.website.sections.testimonialsConfig}
                    />
                  );
                case 'faq':
                  return (
                    <BusinessFaqSection
                      key={`${section}-${idx}`}
                      config={config.website.sections.faq}
                    />
                  );
                case 'customBlocks':
                  return (
                    <BusinessCustomBlocksSection
                      key={`${section}-${idx}`}
                      blocks={rewrittenCustomBlocks}
                    />
                  );
                case 'appBlueprint':
                  return (
                    <BusinessAppBlueprintSection
                      key={`${section}-${idx}`}
                      spec={config.applicationSpec}
                    />
                  );
                case 'contact':
                  return isLandscaping ? (
                    <LandscapingContactSection
                      key={`${section}-${idx}`}
                      business={config.business}
                      contact={publicContact}
                      serviceAreas={config.serviceAreas}
                      estimateHref={estimateHref}
                    />
                  ) : (
                    <BusinessContactSection
                      key={`${section}-${idx}`}
                      business={config.business}
                      contact={publicContact}
                      serviceAreas={config.serviceAreas}
                      inquiryHref={estimateHref}
                    />
                  );
                case 'estimate':
                  return config.website.features.enableLeadForm ? (
                    <PreviewEstimateSection
                      key={`${section}-${idx}`}
                      businessName={config.business.displayName}
                      contact={publicContact}
                      conversion={isLandscaping ? config.industryConfig.conversion : undefined}
                      services={rewrittenServices}
                      inquiryConfig={config.website.sections.inquiryConfig}
                    />
                  ) : null;
                default:
                  return null;
              }
            })
          )}
        </main>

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
                <div>
                  <Heading as="h2" size="lg" tone="inverse">
                    {config.business.displayName}
                  </Heading>
                  <p className="mt-3 text-sm opacity-85">{config.business.description}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-75">
                    Navigation
                  </p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {rewrittenNav.items.map((item) => (
                      <li key={`${item.label}-${item.href}`}>
                        <CoreLink
                          href={item.href}
                          className="text-brand-on-primary no-underline opacity-90 hover:opacity-100 hover:underline"
                        >
                          {item.label}
                        </CoreLink>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-75">
                    Contact
                  </p>
                  <ul className="mt-3 space-y-2 text-sm">
                    <li>{publicContact.phone}</li>
                    <li>{publicContact.email}</li>
                  </ul>
                </div>
                {config.website.footer.showServiceAreas && config.serviceAreas.length > 0 ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider opacity-75">
                      Service Areas
                    </p>
                    <ul className="mt-3 space-y-1.5 text-sm opacity-90">
                      {config.serviceAreas.map((area) => (
                        <li key={area.id}>
                          {area.name}
                          {area.stateOrRegion ? `, ${area.stateOrRegion}` : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </Container>
          </footer>
        </Section>
      </div>
    </ThemeProvider>
  );
}
