import {
  buildBusinessNavigation,
  buildDefaultBusinessPages,
  buildDefaultLandscapingPages,
  buildLandscapingNavigation,
  createDefaultLandscapingHero,
  getIndustryPreset,
  isLandscapingIndustryConfig,
  type AnyClientConfig,
} from '@halden-studio/industries';
import type { ClientAssetRecord, GalleryAsset, ImageAsset } from '@halden-studio/shared-types';

export type AssetAssignmentTarget =
  | { type: 'logo' }
  | { type: 'hero' }
  | { type: 'og' }
  | { type: 'service'; serviceId: string }
  | {
      type: 'gallery';
      title?: string;
      category?: string;
      galleryId?: string;
      asBeforeImage?: boolean;
    }
  | { type: 'team'; caption?: string };

function ensureSinglePageSection(
  sections: string[],
  sectionKey: string,
  preferredBefore?: string[]
): string[] {
  if (sections.includes(sectionKey)) {
    return sections;
  }
  const next = [...sections];
  if (preferredBefore) {
    for (const anchor of preferredBefore) {
      const idx = next.indexOf(anchor);
      if (idx !== -1) {
        next.splice(idx, 0, sectionKey);
        return next;
      }
    }
  }
  next.push(sectionKey);
  return next;
}

function rebuildNavigationForConfig(config: AnyClientConfig): AnyClientConfig['website']['navigation'] {
  const mode = config.website.structure?.mode ?? 'single-page';
  const pages = config.website.structure?.pages ?? [];
  if (isLandscapingIndustryConfig(config)) {
    return buildLandscapingNavigation({
      mode,
      pages,
      enabledSections: config.website.sections.enabledSections,
      enableLeadForm: config.website.features.enableLeadForm,
      ctaLabel: config.website.navigation.primaryCta?.label ?? 'Free Estimate',
    });
  }
  const preset = getIndustryPreset(config.business.industry);
  return buildBusinessNavigation({
    structureMode: mode,
    pages,
    enabledSections: config.website.sections.enabledSections,
    offeringsLabel: preset.offeringItemLabel,
    ctaLabel: config.website.navigation.primaryCta?.label ?? preset.inquiryCtaLabel,
  });
}

function enableMultiPageKey(
  config: AnyClientConfig,
  key: 'about' | 'projects'
): AnyClientConfig['website']['structure'] {
  const current = config.website.structure;
  if (current?.mode !== 'multi-page') {
    return current;
  }
  const existingPages =
    current.pages && current.pages.length > 0
      ? current.pages
      : isLandscapingIndustryConfig(config)
        ? buildDefaultLandscapingPages({
            businessName: config.business.displayName,
            city: config.contact.address?.city ?? 'Local',
            state: config.contact.address?.state ?? 'US',
            includeGallery: config.website.features.enableGallery,
            includeTestimonials: config.website.features.enableTestimonials,
          })
        : buildDefaultBusinessPages({
            businessName: config.business.displayName,
            offeringsLabel: 'Services',
            projectType: config.business.projectType ?? 'website',
            includeGallery: config.website.features.enableGallery,
            includeTestimonials: config.website.features.enableTestimonials,
            includePricing: Boolean(config.website.sections.pricing?.tiers.length),
            includeFaq: Boolean(config.website.sections.faq?.items.length),
          });

  return {
    ...current,
    pages: existingPages.map((page) =>
      page.key === key ? { ...page, enabled: true } : page
    ),
  };
}

export function assignAssetToSlotInConfig(
  config: AnyClientConfig,
  asset: Pick<ClientAssetRecord, 'publicUrl' | 'filename'>,
  target: AssetAssignmentTarget
): AnyClientConfig {
  const next = structuredClone(config);
  const src = asset.publicUrl;

  switch (target.type) {
    case 'logo': {
      next.business.logo = {
        src,
        alt: `${next.business.displayName} logo`,
        width: 240,
        height: 60,
      };
      return next;
    }

    case 'hero': {
      if (!next.website.sections.hero) {
        const isMulti = next.website.structure?.mode === 'multi-page';
        if (isLandscapingIndustryConfig(next)) {
          next.website.sections.hero = createDefaultLandscapingHero({
            businessName: next.business.displayName,
            city: next.contact.address?.city ?? 'Local',
            state: next.contact.address?.state ?? 'Area',
            estimateHref: isMulti ? '/estimate' : '#estimate',
            servicesHref: isMulti ? '/services' : '#services',
          });
        } else {
          next.website.sections.hero = {
            headline: next.business.displayName,
            subheadline: next.business.description,
            primaryCta: {
              label: next.website.navigation.primaryCta?.label ?? 'Get Started',
              href: isMulti ? '/estimate' : '#estimate',
            },
          };
        }
      }
      next.website.sections.hero.backgroundImage = {
        src,
        alt: `${next.business.displayName} featured showcase`,
        width: 1600,
        height: 1000,
      };
      next.website.sections.enabledSections = ensureSinglePageSection(
        next.website.sections.enabledSections,
        'hero',
        ['trustSignals', 'services']
      );
      return next;
    }

    case 'og': {
      next.seo.openGraphImage = {
        src,
        alt: `${next.business.displayName} social share preview`,
        width: 1200,
        height: 630,
      };
      return next;
    }

    case 'service': {
      const idx = next.services.findIndex((svc) => svc.id === target.serviceId);
      if (idx === -1) {
        throw new Error(`Offering "${target.serviceId}" not found in client configuration.`);
      }
      const svc = next.services[idx]!;
      next.services[idx] = {
        ...svc,
        image: {
          src,
          alt: `${svc.title} by ${next.business.displayName}`,
          width: 1200,
          height: 800,
        },
      };
      return next;
    }

    case 'gallery': {
      if (target.galleryId) {
        const idx = next.gallery.findIndex((g) => g.id === target.galleryId);
        if (idx !== -1) {
          const item = next.gallery[idx]!;
          if (target.asBeforeImage) {
            next.gallery[idx] = {
              ...item,
              beforeImage: {
                src,
                alt: `${item.title ?? next.business.displayName} before`,
                width: 1200,
                height: 800,
              },
            };
          } else {
            next.gallery[idx] = {
              ...item,
              image: {
                src,
                alt: item.title ? `${item.title} showcase` : `${next.business.displayName} showcase`,
                width: 1200,
                height: 800,
              },
            };
          }
        }
      } else {
        const cleanTitle =
          target.title?.trim() ||
          `${next.business.displayName} Showcase ${next.gallery.length + 1}`;
        const defaultCategory =
          target.category?.trim() || next.business.industryLabel || 'Showcase';
        const newEntry: GalleryAsset = {
          id: `project-${Date.now().toString(36)}-${next.gallery.length + 1}`,
          title: cleanTitle,
          category: defaultCategory,
          featured: next.gallery.length === 0,
          image: {
            src,
            alt: `${cleanTitle} image`,
            width: 1200,
            height: 800,
          },
        };
        next.gallery = [...next.gallery, newEntry];
      }

      next.website.features.enableGallery = true;
      next.website.sections.enabledSections = ensureSinglePageSection(
        next.website.sections.enabledSections,
        'gallery',
        ['serviceAreas', 'testimonials', 'estimate']
      );
      next.website.structure = enableMultiPageKey(next, 'projects');
      next.website.navigation = rebuildNavigationForConfig(next);
      return next;
    }

    case 'team': {
      const existingAbout = next.website.sections.about;
      const defaultStory = next.business.description;
      const photo: ImageAsset = {
        src,
        alt: target.caption?.trim() || `${next.business.displayName} team photo`,
        caption: target.caption?.trim() || undefined,
        width: 800,
        height: 560,
      };
      next.website.sections.about = {
        heading: existingAbout?.heading ?? `About ${next.business.displayName}`,
        story:
          existingAbout?.story && existingAbout.story.length >= 20
            ? existingAbout.story
            : defaultStory,
        highlights: existingAbout?.highlights,
        teamPhotos: [...(existingAbout?.teamPhotos ?? []), photo],
      };
      next.website.sections.enabledSections = ensureSinglePageSection(
        next.website.sections.enabledSections,
        'about',
        ['services', 'seasonal']
      );
      next.website.structure = enableMultiPageKey(next, 'about');
      next.website.navigation = rebuildNavigationForConfig(next);
      return next;
    }
  }
}

export function replaceAssetUrlInConfig(
  config: AnyClientConfig,
  oldUrl: string,
  newPublicUrl: string
): { config: AnyClientConfig; changed: boolean } {
  const next = structuredClone(config);
  let changed = false;

  if (next.business.logo?.src === oldUrl) {
    next.business.logo = { ...next.business.logo, src: newPublicUrl };
    changed = true;
  }

  if (next.website.sections.hero?.backgroundImage?.src === oldUrl) {
    next.website.sections.hero.backgroundImage = {
      ...next.website.sections.hero.backgroundImage,
      src: newPublicUrl,
    };
    changed = true;
  }

  if (next.seo.openGraphImage?.src === oldUrl) {
    next.seo.openGraphImage = { ...next.seo.openGraphImage, src: newPublicUrl };
    changed = true;
  }

  next.services = next.services.map((service) => {
    if (service.image?.src === oldUrl) {
      changed = true;
      return {
        ...service,
        image: { ...service.image, src: newPublicUrl },
      };
    }
    return service;
  });

  next.gallery = next.gallery.map((item) => {
    let updated = item;
    if (item.image.src === oldUrl) {
      changed = true;
      updated = { ...updated, image: { ...updated.image, src: newPublicUrl } };
    }
    if (updated.beforeImage?.src === oldUrl) {
      changed = true;
      updated = { ...updated, beforeImage: { ...updated.beforeImage, src: newPublicUrl } };
    }
    return updated;
  });

  if (next.website.sections.about?.teamPhotos) {
    next.website.sections.about.teamPhotos = next.website.sections.about.teamPhotos.map((photo) => {
      if (photo.src === oldUrl) {
        changed = true;
        return { ...photo, src: newPublicUrl };
      }
      return photo;
    });
  }

  if (next.website.sections.customBlocks) {
    next.website.sections.customBlocks = next.website.sections.customBlocks.map((block) => {
      if (block.image?.src === oldUrl) {
        changed = true;
        return { ...block, image: { ...block.image, src: newPublicUrl } };
      }
      return block;
    });
  }

  return { config: next, changed };
}

export function removeAssetUrlFromConfig(
  config: AnyClientConfig,
  targetUrl: string
): { config: AnyClientConfig; changed: boolean } {
  const next = structuredClone(config);
  let changed = false;

  if (next.business.logo?.src === targetUrl) {
    next.business.logo = undefined;
    changed = true;
  }

  if (next.website.sections.hero?.backgroundImage?.src === targetUrl) {
    next.website.sections.hero.backgroundImage = undefined;
    changed = true;
  }

  if (next.seo.openGraphImage?.src === targetUrl) {
    next.seo.openGraphImage = undefined;
    changed = true;
  }

  next.services = next.services.map((service) => {
    if (service.image?.src === targetUrl) {
      changed = true;
      return { ...service, image: undefined };
    }
    return service;
  });

  const filteredGallery: GalleryAsset[] = [];
  for (const item of next.gallery) {
    if (item.image.src === targetUrl) {
      changed = true;
      continue;
    }
    if (item.beforeImage?.src === targetUrl) {
      changed = true;
      filteredGallery.push({ ...item, beforeImage: undefined });
      continue;
    }
    filteredGallery.push(item);
  }
  next.gallery = filteredGallery;

  const hasSpotlights =
    isLandscapingIndustryConfig(next) &&
    next.industryConfig.gallery.projectSpotlights.length > 0;
  if (changed && next.gallery.length === 0 && !hasSpotlights) {
    next.website.features.enableGallery = false;
  }

  if (next.website.sections.about?.teamPhotos) {
    const remainingPhotos = next.website.sections.about.teamPhotos.filter(
      (photo) => photo.src !== targetUrl
    );
    if (remainingPhotos.length !== next.website.sections.about.teamPhotos.length) {
      changed = true;
      next.website.sections.about.teamPhotos =
        remainingPhotos.length > 0 ? remainingPhotos : undefined;
    }
  }

  if (next.website.sections.customBlocks) {
    next.website.sections.customBlocks = next.website.sections.customBlocks.map((block) => {
      if (block.image?.src === targetUrl) {
        changed = true;
        return { ...block, image: undefined };
      }
      return block;
    });
  }

  return { config: next, changed };
}

export function describeAssetUsage(
  config: AnyClientConfig,
  publicUrl: string
): string[] {
  const labels: string[] = [];
  if (config.business.logo?.src === publicUrl) {
    labels.push('Logo');
  }
  if (config.website.sections.hero?.backgroundImage?.src === publicUrl) {
    labels.push('Hero Banner');
  }
  if (config.seo.openGraphImage?.src === publicUrl) {
    labels.push('OG Share Image');
  }
  for (const service of config.services) {
    if (service.image?.src === publicUrl) {
      labels.push(`Offering: ${service.title}`);
    }
  }
  for (const item of config.gallery) {
    if (item.image.src === publicUrl) {
      labels.push(`Gallery: ${item.title ?? item.id}`);
    }
    if (item.beforeImage?.src === publicUrl) {
      labels.push(`Gallery Before: ${item.title ?? item.id}`);
    }
  }
  config.website.sections.about?.teamPhotos?.forEach((photo, idx) => {
    if (photo.src === publicUrl) {
      labels.push(photo.caption ? `Team: ${photo.caption}` : `Team Photo #${idx + 1}`);
    }
  });
  config.website.sections.customBlocks?.forEach((block) => {
    if (block.image?.src === publicUrl) {
      labels.push(`Block: ${block.title}`);
    }
  });
  return labels;
}
