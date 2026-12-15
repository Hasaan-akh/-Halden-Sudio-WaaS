import {
  buildDefaultLandscapingPages,
  buildLandscapingNavigation,
  createDefaultLandscapingHero,
  type LandscapingClientConfig,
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

function rebuildNavigationForConfig(config: LandscapingClientConfig): LandscapingClientConfig['website']['navigation'] {
  const mode = config.website.structure?.mode ?? 'single-page';
  const pages = config.website.structure?.pages ?? [];
  return buildLandscapingNavigation({
    mode,
    pages,
    enabledSections: config.website.sections.enabledSections,
    enableLeadForm: config.website.features.enableLeadForm,
    ctaLabel: config.website.navigation.primaryCta?.label ?? 'Free Estimate',
  });
}

function enableMultiPageKey(
  config: LandscapingClientConfig,
  key: 'about' | 'projects'
): LandscapingClientConfig['website']['structure'] {
  const current = config.website.structure;
  if (current?.mode !== 'multi-page') {
    return current;
  }
  const existingPages =
    current.pages && current.pages.length > 0
      ? current.pages
      : buildDefaultLandscapingPages({
          businessName: config.business.displayName,
          city: config.contact.address?.city ?? 'Local',
          state: config.contact.address?.state ?? 'US',
          includeGallery: config.website.features.enableGallery,
          includeTestimonials: config.website.features.enableTestimonials,
        });

  return {
    ...current,
    pages: existingPages.map((page) =>
      page.key === key ? { ...page, enabled: true } : page
    ),
  };
}

export function assignAssetToSlotInConfig(
  config: LandscapingClientConfig,
  asset: Pick<ClientAssetRecord, 'publicUrl' | 'filename'>,
  target: AssetAssignmentTarget
): LandscapingClientConfig {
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
        next.website.sections.hero = createDefaultLandscapingHero({
          businessName: next.business.displayName,
          city: next.contact.address?.city ?? 'Local',
          state: next.contact.address?.state ?? 'Area',
          estimateHref: isMulti ? '/estimate' : '#estimate',
          servicesHref: isMulti ? '/services' : '#services',
        });
      }
      next.website.sections.hero.backgroundImage = {
        src,
        alt: `${next.business.displayName} featured project`,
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
        throw new Error(`Service "${target.serviceId}" not found in client configuration.`);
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
                alt: `${item.title ?? 'Landscaping project'} before`,
                width: 1200,
                height: 800,
              },
            };
          } else {
            next.gallery[idx] = {
              ...item,
              image: {
                src,
                alt: item.title ? `${item.title} completed project` : `${next.business.displayName} project photo`,
                width: 1200,
                height: 800,
              },
            };
          }
        }
      } else {
        const cleanTitle =
          target.title?.trim() ||
          `${next.business.displayName} Project ${next.gallery.length + 1}`;
        const newEntry: GalleryAsset = {
          id: `project-${Date.now().toString(36)}-${next.gallery.length + 1}`,
          title: cleanTitle,
          category: target.category?.trim() || 'Landscaping',
          featured: next.gallery.length === 0,
          image: {
            src,
            alt: `${cleanTitle} completed landscaping photo`,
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
      const defaultStory = `${next.business.displayName} serves homeowners and commercial properties with reliable landscaping maintenance, stonework, and clear written estimates.`;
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
  config: LandscapingClientConfig,
  oldUrl: string,
  newPublicUrl: string
): { config: LandscapingClientConfig; changed: boolean } {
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

  return { config: next, changed };
}

export function removeAssetUrlFromConfig(
  config: LandscapingClientConfig,
  targetUrl: string
): { config: LandscapingClientConfig; changed: boolean } {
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

  if (
    changed &&
    next.gallery.length === 0 &&
    next.industryConfig.gallery.projectSpotlights.length === 0
  ) {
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

  return { config: next, changed };
}

export function describeAssetUsage(
  config: LandscapingClientConfig,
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
      labels.push(`Service: ${service.title}`);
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
  return labels;
}
