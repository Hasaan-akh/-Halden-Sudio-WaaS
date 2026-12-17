'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ALL_SECTION_DEFINITIONS,
  APP_MODULE_PRESETS,
  FONT_PAIRING_PRESETS,
  getIndustryPreset,
  INDUSTRY_PRESETS,
  US_LANDSCAPING_INDUSTRY_ID,
} from '@halden-studio/industries';
import type {
  ApplicationModuleKind,
  ClientAssetCategory,
  ClientAssetRecord,
  ClientPackageTier,
  ClientPaymentStatus,
  LeadHandlingMode,
  ProjectType,
  WebsitePageKey,
  WebsiteStructureMode,
} from '@halden-studio/shared-types';
import { assignAssetToSlotInConfig } from '@/lib/asset-refs';
import type { PortalClientDTO } from './types';

type OnboardingImageSlot = 'logo' | 'hero' | 'service' | 'gallery' | 'team' | 'og';

interface QueuedOnboardingImage {
  file: File;
  previewUrl: string;
}

export interface ClientOnboardingWizardProps {
  onCreated: (client: PortalClientDTO) => void;
  onCancel: () => void;
}

const MULTI_PAGE_OPTIONS: Array<{
  key: WebsitePageKey;
  label: string;
  path: string;
  appOnly?: boolean;
}> = [
  { key: 'about', label: 'About', path: '/about' },
  { key: 'services', label: 'Offerings & Details', path: '/services' },
  { key: 'pricing', label: 'Pricing & Plans', path: '/pricing' },
  { key: 'projects', label: 'Showcase & Gallery', path: '/projects' },
  { key: 'reviews', label: 'Reviews', path: '/reviews' },
  { key: 'faq', label: 'FAQ', path: '/faq' },
  { key: 'app', label: 'App Workspace Preview', path: '/app', appOnly: true },
  { key: 'contact', label: 'Contact & Hours', path: '/contact' },
  { key: 'estimate', label: 'Inquiry / Quote', path: '/estimate' },
];

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function ClientOnboardingWizard({
  onCreated,
  onCancel,
}: ClientOnboardingWizardProps) {
  const initialPreset = getIndustryPreset('custom');

  // Project Type & Industry
  const [projectType, setProjectType] = useState<ProjectType>('website');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('custom');
  const [customIndustrySlug, setCustomIndustrySlug] = useState<string>('');
  const [industryLabel, setIndustryLabel] = useState<string>(initialPreset.label);
  const [niche, setNiche] = useState<string>('');
  const [businessModel, setBusinessModel] = useState<string>('');

  // Business Identity
  const [businessName, setBusinessName] = useState('');
  const [clientId, setClientId] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [legalName, setLegalName] = useState('');
  const [primaryDomain, setPrimaryDomain] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [establishedYear, setEstablishedYear] = useState('');

  // Contact & Location
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [remoteBusiness, setRemoteBusiness] = useState(false);
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Lead Handling
  const [leadMode, setLeadMode] = useState<LeadHandlingMode>('email');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappPrefillIntro, setWhatsappPrefillIntro] = useState('');
  const [manualInstructions, setManualInstructions] = useState('');
  const [leadRecipientEmail, setLeadRecipientEmail] = useState('');
  const [inquiryCtaLabel, setInquiryCtaLabel] = useState('');

  // Structure & Sections
  const [structureMode, setStructureMode] = useState<WebsiteStructureMode>('single-page');
  const [enabledPages, setEnabledPages] = useState<WebsitePageKey[]>([
    'home',
    'about',
    'services',
    'pricing',
    'faq',
    'contact',
    'estimate',
  ]);
  const [generateServiceDetailPages, setGenerateServiceDetailPages] = useState(true);
  const [enabledSections, setEnabledSections] = useState<string[]>([
    'hero',
    'trustSignals',
    'services',
    'pricing',
    'faq',
    'contact',
    'estimate',
  ]);

  // Branding & Typography
  const [colorsTouched, setColorsTouched] = useState(false);
  const [primaryColor, setPrimaryColor] = useState(initialPreset.palette.primary);
  const [secondaryColor, setSecondaryColor] = useState(initialPreset.palette.secondary);
  const [accentColor, setAccentColor] = useState(initialPreset.palette.accent);
  const [backgroundColor, setBackgroundColor] = useState(initialPreset.palette.background);
  const [surfaceColor, setSurfaceColor] = useState(initialPreset.palette.surface);
  const [textColor, setTextColor] = useState(initialPreset.palette.text);
  const [mutedTextColor, setMutedTextColor] = useState(initialPreset.palette.mutedText);
  const [fontPairingId, setFontPairingId] = useState(FONT_PAIRING_PRESETS[0]!.id);
  const [fontScale, setFontScale] = useState<'compact' | 'standard' | 'relaxed'>('standard');
  const [borderRadius, setBorderRadius] = useState<'none' | 'sm' | 'md' | 'lg' | 'full'>('md');
  const [colorMode, setColorMode] = useState<'light' | 'dark' | 'system'>('light');

  // Optional Story, Areas & SEO
  const [aboutStory, setAboutStory] = useState('');
  const [areaName, setAreaName] = useState('');
  const [areaState, setAreaState] = useState('');
  const [areaZips, setAreaZips] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  // Web Application Architecture (when projectType === 'web-application')
  const [appTitle, setAppTitle] = useState('');
  const [appSummary, setAppSummary] = useState('');
  const [primaryRolesInput, setPrimaryRolesInput] = useState('Customer, Operator, Admin');
  const [selectedAppModules, setSelectedAppModules] = useState<ApplicationModuleKind[]>([
    'customer-portal',
    'dashboard',
  ]);
  const [customModuleNamesInput, setCustomModuleNamesInput] = useState('');

  // Admin billing metadata
  const [packageTier, setPackageTier] = useState<ClientPackageTier>('starter');
  const [paymentStatus, setPaymentStatus] = useState<ClientPaymentStatus>('pending');

  // Asset uploads
  const [queuedImages, setQueuedImages] = useState<
    Partial<Record<OnboardingImageSlot, QueuedOnboardingImage>>
  >({});
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryCategory, setGalleryCategory] = useState(initialPreset.label);
  const [teamCaption, setTeamCaption] = useState('');
  const [createdClientRef, setCreatedClientRef] = useState<PortalClientDTO | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitStatusText, setSubmitStatusText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<Array<{ path: string; message: string }>>([]);

  useEffect(() => {
    return () => {
      for (const entry of Object.values(queuedImages)) {
        if (entry?.previewUrl) {
          URL.revokeObjectURL(entry.previewUrl);
        }
      }
    };
  }, [queuedImages]);

  const activePreset = getIndustryPreset(selectedPresetId);
  const isStrictLandscaping =
    selectedPresetId === US_LANDSCAPING_INDUSTRY_ID && projectType === 'website';

  function handlePresetSelect(presetId: string) {
    setSelectedPresetId(presetId);
    const preset = getIndustryPreset(presetId);
    setIndustryLabel(preset.label);
    setGalleryCategory(preset.label);
    if (presetId === US_LANDSCAPING_INDUSTRY_ID) {
      setRemoteBusiness(false);
      setLeadMode('whatsapp');
    }
    if (!colorsTouched) {
      setPrimaryColor(preset.palette.primary);
      setSecondaryColor(preset.palette.secondary);
      setAccentColor(preset.palette.accent);
      setBackgroundColor(preset.palette.background);
      setSurfaceColor(preset.palette.surface);
      setTextColor(preset.palette.text);
      setMutedTextColor(preset.palette.mutedText);
    }
  }

  function handleProjectTypeChange(nextType: ProjectType) {
    setProjectType(nextType);
    if (nextType === 'web-application') {
      setEnabledSections((prev) =>
        prev.includes('appBlueprint') ? prev : ['hero', 'trustSignals', 'appBlueprint', ...prev.filter((s) => s !== 'hero' && s !== 'trustSignals')]
      );
      setEnabledPages((prev) => (prev.includes('app') ? prev : [...prev, 'app']));
    } else {
      setEnabledSections((prev) => prev.filter((s) => s !== 'appBlueprint'));
      setEnabledPages((prev) => prev.filter((p) => p !== 'app'));
    }
  }

  function handleSelectImage(
    slot: OnboardingImageSlot,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    setQueuedImages((prev) => {
      const previous = prev[slot];
      if (previous?.previewUrl) {
        URL.revokeObjectURL(previous.previewUrl);
      }
      return {
        ...prev,
        [slot]: {
          file,
          previewUrl: URL.createObjectURL(file),
        },
      };
    });
  }

  function clearQueuedImage(slot: OnboardingImageSlot) {
    setQueuedImages((prev) => {
      const previous = prev[slot];
      if (previous?.previewUrl) {
        URL.revokeObjectURL(previous.previewUrl);
      }
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  }

  function handleBusinessNameChange(val: string) {
    setBusinessName(val);
    if (!slugTouched) {
      setClientId(toSlug(val));
    }
  }

  function togglePage(key: WebsitePageKey) {
    setEnabledPages((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  function toggleSection(key: string) {
    setEnabledSections((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  function toggleAppModule(kind: ApplicationModuleKind) {
    setSelectedAppModules((prev) =>
      prev.includes(kind) ? prev.filter((item) => item !== kind) : [...prev, kind]
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIssues([]);
    setSubmitting(true);
    setSubmitStatusText('Creating client configuration...');

    const primaryAreaName = areaName.trim() || (!remoteBusiness ? city.trim() : '');
    const primaryAreaState = areaState.trim() || stateCode.trim();
    const parsedZips = areaZips
      .split(',')
      .map((z) => z.trim())
      .filter(Boolean);
    const hasTeamImage = Boolean(queuedImages.team);
    const effectiveAboutStory =
      aboutStory.trim() ||
      (hasTeamImage
        ? `${businessName.trim() || 'Our team'} partners with clients across ${city.trim() || 'our market'} to deliver reliable, quality-focused outcomes.`
        : '');

    const selectedFont =
      FONT_PAIRING_PRESETS.find((f) => f.id === fontPairingId) ?? FONT_PAIRING_PRESETS[0]!;

    const effectiveIndustrySlug =
      selectedPresetId === 'custom' && customIndustrySlug.trim()
        ? toSlug(customIndustrySlug)
        : selectedPresetId === 'custom' && industryLabel.trim() && industryLabel !== initialPreset.label
          ? toSlug(industryLabel)
          : selectedPresetId;

    const hasValidAddress =
      !remoteBusiness && city.trim().length >= 1 && stateCode.trim().length >= 2;

    const sectionsWithMedia = Array.from(
      new Set([
        ...enabledSections,
        ...(queuedImages.gallery ? ['gallery'] : []),
        ...(effectiveAboutStory ? ['about'] : []),
      ])
    );

    const parsedRoles = primaryRolesInput
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);
    const parsedCustomModules = customModuleNamesInput
      .split(',')
      .map((m) => m.trim())
      .filter((m) => m.length >= 2);

    const basePayload: Record<string, unknown> = {
      clientId: clientId.trim(),
      projectType,
      businessName: businessName.trim(),
      legalName: legalName.trim() || undefined,
      industry: effectiveIndustrySlug || 'custom',
      industryLabel: industryLabel.trim() || activePreset.label,
      niche: niche.trim() || undefined,
      businessModel: businessModel.trim() || undefined,
      tagline: tagline.trim() || undefined,
      description: description.trim(),
      licenseNumber: licenseNumber.trim() || undefined,
      establishedYear: establishedYear.trim() ? Number(establishedYear) : undefined,
      primaryDomain: primaryDomain.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: hasValidAddress
        ? {
            street: street.trim() || undefined,
            city: city.trim(),
            state: stateCode.trim(),
            postalCode: postalCode.trim() || undefined,
            country: 'US',
          }
        : undefined,
      leadHandling: {
        mode: leadMode,
        whatsappNumber: whatsappNumber.trim() || undefined,
        whatsappPrefillIntro: whatsappPrefillIntro.trim() || undefined,
        manualInstructions: manualInstructions.trim() || undefined,
      },
      leadRouting: leadRecipientEmail.trim()
        ? { recipientEmail: leadRecipientEmail.trim() }
        : undefined,
      branding: {
        colors: {
          primary: primaryColor,
          secondary: secondaryColor,
          accent: accentColor,
          background: backgroundColor,
          surface: surfaceColor,
          text: textColor,
          mutedText: mutedTextColor,
        },
        typography: {
          headingFont: selectedFont.headingFont,
          bodyFont: selectedFont.bodyFont,
          scale: fontScale,
        },
        borderRadius,
        colorMode,
      },
      about: effectiveAboutStory ? { story: effectiveAboutStory } : undefined,
      serviceAreas: primaryAreaName
        ? [
            {
              id: toSlug(primaryAreaName) || 'primary-area',
              name: primaryAreaName,
              stateOrRegion: primaryAreaState || undefined,
              postalCodes: parsedZips.length > 0 ? parsedZips : undefined,
              isPrimary: true,
            },
          ]
        : [],
      seo:
        seoTitle.trim() || seoDescription.trim()
          ? {
              defaultTitle: seoTitle.trim() || undefined,
              defaultDescription: seoDescription.trim() || undefined,
            }
          : undefined,
      structureMode,
      enabledPages: Array.from(new Set<WebsitePageKey>(['home', ...enabledPages])),
      generateServiceDetailPages,
      features: {
        enableLeadForm: sectionsWithMedia.includes('estimate'),
        enableTestimonials: sectionsWithMedia.includes('testimonials'),
        enableGallery: Boolean(queuedImages.gallery) || sectionsWithMedia.includes('gallery'),
      },
    };

    if (!isStrictLandscaping) {
      basePayload.enabledSections = sectionsWithMedia;
      if (inquiryCtaLabel.trim()) {
        basePayload.inquiryConfig = {
          submitLabel: inquiryCtaLabel.trim(),
        };
      }
      if (projectType === 'web-application') {
        basePayload.appSpec = {
          appTitle: appTitle.trim() || undefined,
          appSummary: appSummary.trim() || undefined,
          primaryRoles: parsedRoles.length > 0 ? parsedRoles : undefined,
          selectedModules:
            selectedAppModules.length > 0 ? selectedAppModules : ['customer-portal'],
          customModuleNames: parsedCustomModules,
        };
      }
    }

    try {
      let workingClient = createdClientRef;
      if (!workingClient || workingClient.clientId !== clientId.trim()) {
        const response = await fetch('/api/admin/clients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            onboarding: basePayload,
            packageTier,
            paymentStatus,
            cloudflareProjectName: clientId.trim(),
          }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          client?: PortalClientDTO;
          error?: string;
          issues?: Array<{ path: string; message: string }>;
        };

        if (!response.ok || !data.client) {
          setError(data.error ?? 'Failed to create client configuration.');
          setIssues(data.issues ?? []);
          return;
        }

        workingClient = data.client;
        setCreatedClientRef(workingClient);
      }

      const pendingUploads = (
        ['logo', 'hero', 'service', 'gallery', 'team', 'og'] as OnboardingImageSlot[]
      )
        .map((slot) => ({ slot, entry: queuedImages[slot] }))
        .filter(
          (item): item is { slot: OnboardingImageSlot; entry: QueuedOnboardingImage } =>
            Boolean(item.entry)
        );

      if (pendingUploads.length > 0) {
        let nextConfig = structuredClone(workingClient.config);

        for (let idx = 0; idx < pendingUploads.length; idx += 1) {
          const { slot, entry } = pendingUploads[idx]!;
          setSubmitStatusText(
            `Uploading ${slot} image (${idx + 1}/${pendingUploads.length})...`
          );

          const formData = new FormData();
          formData.set('category', slot as ClientAssetCategory);
          formData.set('file', entry.file);

          const uploadRes = await fetch(
            `/api/admin/clients/${workingClient.clientId}/assets`,
            {
              method: 'POST',
              body: formData,
            }
          );
          const uploadData = (await uploadRes.json().catch(() => ({}))) as {
            asset?: ClientAssetRecord;
            error?: string;
          };

          if (!uploadRes.ok || !uploadData.asset) {
            setError(
              `Client "${workingClient.clientId}" was created, but uploading the ${slot} image failed: ${uploadData.error ?? 'Unknown upload error'}. Fix or clear that file and submit again to finish binding.`
            );
            return;
          }

          if (slot === 'logo') {
            nextConfig = assignAssetToSlotInConfig(nextConfig, uploadData.asset, { type: 'logo' });
          } else if (slot === 'hero') {
            nextConfig = assignAssetToSlotInConfig(nextConfig, uploadData.asset, { type: 'hero' });
          } else if (slot === 'og') {
            nextConfig = assignAssetToSlotInConfig(nextConfig, uploadData.asset, { type: 'og' });
          } else if (slot === 'service') {
            const firstService = nextConfig.services[0];
            if (firstService) {
              nextConfig = assignAssetToSlotInConfig(nextConfig, uploadData.asset, {
                type: 'service',
                serviceId: firstService.id,
              });
            }
          } else if (slot === 'gallery') {
            nextConfig = assignAssetToSlotInConfig(nextConfig, uploadData.asset, {
              type: 'gallery',
              title: galleryTitle.trim() || `${nextConfig.business.displayName} Showcase`,
              category: galleryCategory.trim() || industryLabel.trim() || 'Showcase',
            });
          } else if (slot === 'team') {
            nextConfig = assignAssetToSlotInConfig(nextConfig, uploadData.asset, {
              type: 'team',
              caption: teamCaption.trim() || undefined,
            });
          }
        }

        setSubmitStatusText('Binding uploaded image paths to client.config.json...');
        const updateRes = await fetch(
          `/api/admin/clients/${workingClient.clientId}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ config: nextConfig }),
          }
        );
        const updateData = (await updateRes.json().catch(() => ({}))) as {
          client?: PortalClientDTO;
          error?: string;
        };
        if (!updateRes.ok || !updateData.client) {
          setError(
            updateData.error ??
              'Uploaded assets succeeded, but saving image paths to client.config.json failed.'
          );
          return;
        }

        workingClient = updateData.client;
      }

      onCreated(workingClient);
    } catch {
      setError('Network error while creating client project.');
    } finally {
      setSubmitting(false);
      setSubmitStatusText(null);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e4e7ec] pb-5">
        <div>
          <p className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.12em] text-[#525c68]">
            Guided Project Builder
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#14171a]">
            Create New Client Project
          </h2>
          <p className="mt-1 text-sm text-[#525c68]">
            Generate a tenant-isolated business website or interactive web-application prototype for any industry or niche.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#d0d5dd] bg-white px-4 py-2 text-sm font-medium text-[#344054] hover:bg-[#f9fafb]"
        >
          Cancel
        </button>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-semibold">{error}</p>
          {issues.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
              {issues.map((issue, idx) => (
                <li key={`${issue.path}-${idx}`}>
                  <span className="font-mono font-semibold">{issue.path}</span>: {issue.message}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {/* Section 1: Project Type & Industry */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6 space-y-5">
        <h3 className="text-base font-semibold text-[#14171a]">
          1. Product Type &amp; Business Classification
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => handleProjectTypeChange('website')}
            className={`rounded-lg border p-4 text-left transition-colors ${
              projectType === 'website'
                ? 'border-[#1b4332] bg-[#1b4332]/5 ring-1 ring-[#1b4332]'
                : 'border-[#e4e7ec] hover:border-[#cfd4dc]'
            }`}
          >
            <p className="text-sm font-semibold text-[#14171a]">Business Website</p>
            <p className="mt-1 text-xs text-[#525c68]">
              Single-page or multi-page static website with customizable sections, catalog, pricing, FAQ, and lead intake.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleProjectTypeChange('web-application')}
            className={`rounded-lg border p-4 text-left transition-colors ${
              projectType === 'web-application'
                ? 'border-[#1b4332] bg-[#1b4332]/5 ring-1 ring-[#1b4332]'
                : 'border-[#e4e7ec] hover:border-[#cfd4dc]'
            }`}
          >
            <p className="text-sm font-semibold text-[#14171a]">Web Application Prototype</p>
            <p className="mt-1 text-xs text-[#525c68]">
              Adds interactive UI module previews (customer portal, booking, dashboard, workflow) alongside honest backend/DB requirements.
            </p>
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              Industry Preset *
            </label>
            <select
              value={selectedPresetId}
              onChange={(e) => handlePresetSelect(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            >
              {INDUSTRY_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              Public Industry / Category Label
            </label>
            <input
              type="text"
              value={industryLabel}
              onChange={(e) => setIndustryLabel(e.target.value)}
              placeholder="e.g. Pediatric Dentistry, Specialty Coffee, Freight Brokerage"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>

          {selectedPresetId === 'custom' ? (
            <div>
              <label className="block text-xs font-semibold text-[#344054]">
                Custom Industry Slug (Optional)
              </label>
              <input
                type="text"
                value={customIndustrySlug}
                onChange={(e) => setCustomIndustrySlug(e.target.value.toLowerCase())}
                placeholder="Auto-derived from category label (e.g. veterinary-clinic)"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] font-mono px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
              />
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              Specific Niche (Optional)
            </label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. B2B Cold-Chain Freight or Luxury Kitchen Remodeling"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              Business Model (Optional)
            </label>
            <input
              type="text"
              value={businessModel}
              onChange={(e) => setBusinessModel(e.target.value)}
              placeholder="e.g. Retainer, Subscription SaaS, Local Service, Direct Retail"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Business Identity */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6">
        <h3 className="text-base font-semibold text-[#14171a]">2. Business Identity &amp; Domain</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Business Display Name *</label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => handleBusinessNameChange(e.target.value)}
              placeholder="e.g. Summit Peak Builders"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Client Slug ID *</label>
            <input
              type="text"
              required
              value={clientId}
              onChange={(e) => {
                setSlugTouched(true);
                setClientId(e.target.value.toLowerCase());
              }}
              placeholder="summit-peak-builders"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] font-mono px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Legal Entity Name</label>
            <input
              type="text"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="Optional legal entity"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Primary Domain *</label>
            <input
              type="text"
              required
              value={primaryDomain}
              onChange={(e) => setPrimaryDomain(e.target.value)}
              placeholder="examplebusiness.com"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder={activePreset.taglineTemplate}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#344054]">Established Year</label>
              <input
                type="number"
                value={establishedYear}
                onChange={(e) => setEstablishedYear(e.target.value)}
                placeholder="2020"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344054]">Registration / License #</label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="Optional"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#344054]">
              Business Description (min 10 chars) *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what the business offers, who it serves, and key differentiators."
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Optional Web App Spec Section */}
      {projectType === 'web-application' ? (
        <section className="rounded-xl border border-[#e4e7ec] bg-white p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#14171a]">
              3. Web Application Architecture &amp; Modules
            </h3>
            <p className="mt-1 text-xs text-[#525c68]">
              Select UI modules to prototype on the dedicated <span className="font-mono">/app</span> route and homepage blueprint section.
            </p>
          </div>

          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <p className="font-semibold">Honest Static Prototype Scope</p>
            <p className="mt-1">
              Static exports render interactive UI preview layouts, sample records, and architecture specs. Persistent database writes, user authentication sessions, and transactional email delivery are not bundled and require connecting external backend/DB/auth/email services.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#344054]">Application Title</label>
              <input
                type="text"
                value={appTitle}
                onChange={(e) => setAppTitle(e.target.value)}
                placeholder="Defaults to <Business Name> Web Application"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344054]">
                User Roles (comma-separated)
              </label>
              <input
                type="text"
                value={primaryRolesInput}
                onChange={(e) => setPrimaryRolesInput(e.target.value)}
                placeholder="Customer, Operator, Admin"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#344054]">Application Summary</label>
              <textarea
                rows={2}
                value={appSummary}
                onChange={(e) => setAppSummary(e.target.value)}
                placeholder="Describe core workflows, dashboards, or portal interactions."
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525c68]">
              Application Modules
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {APP_MODULE_PRESETS.map((mod) => {
                const checked = selectedAppModules.includes(mod.kind);
                return (
                  <label
                    key={mod.kind}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs ${
                      checked
                        ? 'border-[#1b4332] bg-[#1b4332]/5'
                        : 'border-[#e4e7ec] bg-[#f9fafb]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAppModule(mod.kind)}
                      className="mt-0.5 h-4 w-4 accent-[#1b4332]"
                    />
                    <div>
                      <p className="font-semibold text-[#14171a]">{mod.name}</p>
                      <p className="mt-0.5 text-[#525c68]">{mod.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              Custom Module Names (comma-separated, optional)
            </label>
            <input
              type="text"
              value={customModuleNamesInput}
              onChange={(e) => setCustomModuleNamesInput(e.target.value)}
              placeholder="e.g. Inventory Tracker, Partner Onboarding"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
            />
          </div>
        </section>
      ) : null}

      {/* Contact & Lead Handling */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[#14171a]">
            {projectType === 'web-application' ? '4.' : '3.'} Contact, Location &amp; Lead Handling
          </h3>
          {!isStrictLandscaping ? (
            <label className="flex items-center gap-2 text-xs font-medium text-[#344054]">
              <input
                type="checkbox"
                checked={remoteBusiness}
                onChange={(e) => setRemoteBusiness(e.target.checked)}
                className="h-4 w-4 accent-[#1b4332]"
              />
              <span>Online / remote business (physical city/state optional)</span>
            </label>
          ) : null}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Public Phone *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 234-5678"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Public Contact Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hello@business.com"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Lead Routing Email (Private)</label>
            <input
              type="email"
              value={leadRecipientEmail}
              onChange={(e) => setLeadRecipientEmail(e.target.value)}
              placeholder="Defaults to public email"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Street Address</label>
            <input
              type="text"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              disabled={remoteBusiness}
              placeholder={remoteBusiness ? 'Not required' : 'Optional'}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm disabled:bg-[#f9fafb]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              City {isStrictLandscaping || !remoteBusiness ? '*' : '(Optional)'}
            </label>
            <input
              type="text"
              required={isStrictLandscaping || !remoteBusiness}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              disabled={remoteBusiness}
              placeholder="Austin"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm disabled:bg-[#f9fafb]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#344054]">
                State {isStrictLandscaping || !remoteBusiness ? '*' : '(Opt.)'}
              </label>
              <input
                type="text"
                required={isStrictLandscaping || !remoteBusiness}
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                disabled={remoteBusiness}
                placeholder="TX"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm disabled:bg-[#f9fafb]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344054]">ZIP / Postal</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                disabled={remoteBusiness}
                placeholder="78701"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm disabled:bg-[#f9fafb]"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-[#e4e7ec] pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#525c68]">
            Lead Capture Handling Mode
          </p>
          <div className="mt-3 rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-3 text-xs text-[#344054]">
            <strong>Email &amp; Inbox Status:</strong> Halden Studio generates contact UI and <span className="font-mono">/api/leads</span> validation handlers, but does not bundle email hosting, client mailboxes, or an active SMTP/Resend transport. Use WhatsApp for zero-config delivery or connect an external email API / webhook for inbox forwarding.
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-4">
            {(
              [
                {
                  mode: 'whatsapp',
                  title: 'WhatsApp Direct',
                  desc: 'Opens pre-filled inquiry summary directly in WhatsApp.',
                },
                {
                  mode: 'both',
                  title: 'WhatsApp + Web Form',
                  desc: 'Visitors toggle between WhatsApp and online inquiry form.',
                },
                {
                  mode: 'email',
                  title: 'Online Inquiry Form',
                  desc: 'Submits structured JSON to /api/leads (requires webhook or email adapter).',
                },
                {
                  mode: 'manual',
                  title: 'Direct Call & Email',
                  desc: 'Click-to-call and email link without an interactive form.',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.mode}
                type="button"
                onClick={() => setLeadMode(opt.mode)}
                className={`rounded-lg border p-3.5 text-left transition-colors ${
                  leadMode === opt.mode
                    ? 'border-[#1b4332] bg-[#1b4332]/5 ring-1 ring-[#1b4332]'
                    : 'border-[#e4e7ec] bg-white hover:border-[#cfd4dc]'
                }`}
              >
                <p className="text-sm font-semibold text-[#14171a]">{opt.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#525c68]">{opt.desc}</p>
              </button>
            ))}
          </div>

          {!isStrictLandscaping ? (
            <div className="mt-4 max-w-sm">
              <label className="block text-xs font-semibold text-[#344054]">
                Primary Inquiry CTA Button Label
              </label>
              <input
                type="text"
                value={inquiryCtaLabel}
                onChange={(e) => setInquiryCtaLabel(e.target.value)}
                placeholder={activePreset.inquiryCtaLabel}
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
              />
            </div>
          ) : null}

          {leadMode === 'whatsapp' || leadMode === 'both' ? (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#344054]">
                  Client WhatsApp Business Number *
                </label>
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#344054]">
                  Custom WhatsApp Pre-fill Intro
                </label>
                <input
                  type="text"
                  value={whatsappPrefillIntro}
                  onChange={(e) => setWhatsappPrefillIntro(e.target.value)}
                  placeholder="Optional greeting line"
                  className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
                />
              </div>
            </div>
          ) : null}

          {leadMode === 'manual' ? (
            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#344054]">
                Manual Contact Instructions
              </label>
              <input
                type="text"
                value={manualInstructions}
                onChange={(e) => setManualInstructions(e.target.value)}
                placeholder="Call our office during business hours or send an email directly."
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
              />
            </div>
          ) : null}
        </div>
      </section>

      {/* Structure, Sections, Typography & Branding */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6 space-y-6">
        <h3 className="text-base font-semibold text-[#14171a]">
          {projectType === 'web-application' ? '5.' : '4.'} Pages, Sections, Typography &amp; Colors
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => setStructureMode('single-page')}
            className={`rounded-lg border p-4 text-left ${
              structureMode === 'single-page'
                ? 'border-[#1b4332] bg-[#1b4332]/5 ring-1 ring-[#1b4332]'
                : 'border-[#e4e7ec] hover:border-[#cfd4dc]'
            }`}
          >
            <p className="text-sm font-semibold text-[#14171a]">Single-Page Website</p>
            <p className="mt-1 text-xs text-[#525c68]">
              Renders enabled sections vertically on `/` with smooth anchor links.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStructureMode('multi-page')}
            className={`rounded-lg border p-4 text-left ${
              structureMode === 'multi-page'
                ? 'border-[#1b4332] bg-[#1b4332]/5 ring-1 ring-[#1b4332]'
                : 'border-[#e4e7ec] hover:border-[#cfd4dc]'
            }`}
          >
            <p className="text-sm font-semibold text-[#14171a]">Multi-Page Static Site</p>
            <p className="mt-1 text-xs text-[#525c68]">
              Separate static routes including `/about`, `/services`, `/pricing`, `/faq`, `/contact`, and custom pages editable later in workspace.
            </p>
          </button>
        </div>

        {structureMode === 'multi-page' ? (
          <div className="rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525c68]">
              Enabled Multi-Page Routes
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {MULTI_PAGE_OPTIONS.filter(
                (opt) => !opt.appOnly || projectType === 'web-application'
              ).map((page) => (
                <label key={page.key} className="flex items-center gap-2 text-sm text-[#14171a]">
                  <input
                    type="checkbox"
                    checked={enabledPages.includes(page.key)}
                    onChange={() => togglePage(page.key)}
                    className="h-4 w-4 rounded border-[#d0d5dd] accent-[#1b4332]"
                  />
                  <span>
                    {page.label} <span className="font-mono text-xs text-[#525c68]">{page.path}</span>
                  </span>
                </label>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2 border-t border-[#e4e7ec] pt-3 text-sm text-[#14171a]">
              <input
                type="checkbox"
                checked={generateServiceDetailPages}
                onChange={(e) => setGenerateServiceDetailPages(e.target.checked)}
                className="h-4 w-4 rounded border-[#d0d5dd] accent-[#1b4332]"
              />
              <span>Generate detail pages for each offering (`/services/&lt;id&gt;`)</span>
            </label>
          </div>
        ) : null}

        {!isStrictLandscaping ? (
          <div className="rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525c68]">
              Initial Homepage / Layout Sections (Customizable &amp; Reorderable in Workspace)
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {ALL_SECTION_DEFINITIONS.filter((s) => {
                if (s.key === 'seasonal' && selectedPresetId !== US_LANDSCAPING_INDUSTRY_ID) return false;
                if (s.key === 'appBlueprint' && projectType !== 'web-application') return false;
                return true;
              }).map((sectionDef) => (
                <label key={sectionDef.key} className="flex items-center gap-2 text-xs text-[#14171a]">
                  <input
                    type="checkbox"
                    checked={enabledSections.includes(sectionDef.key)}
                    onChange={() => toggleSection(sectionDef.key)}
                    className="h-4 w-4 rounded border-[#d0d5dd] accent-[#1b4332]"
                  />
                  <span>{sectionDef.label}</span>
                </label>
              ))}
            </div>
          </div>
        ) : null}

        {/* Service Area / Primary Location */}
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              Primary Market / Location
            </label>
            <input
              type="text"
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              placeholder={remoteBusiness ? 'Optional (e.g. North America)' : 'Defaults to City above'}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Region / State</label>
            <input
              type="text"
              value={areaState}
              onChange={(e) => setAreaState(e.target.value)}
              placeholder="Optional"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Postal Codes (comma-separated)</label>
            <input
              type="text"
              value={areaZips}
              onChange={(e) => setAreaZips(e.target.value)}
              placeholder="Optional"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Colors & Typography */}
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Primary Color</label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => {
                  setColorsTouched(true);
                  setPrimaryColor(e.target.value);
                }}
                className="h-9 w-12 cursor-pointer rounded border border-[#d0d5dd]"
              />
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => {
                  setColorsTouched(true);
                  setPrimaryColor(e.target.value);
                }}
                className="w-full rounded-lg border border-[#d0d5dd] font-mono px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Secondary Color</label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => {
                  setColorsTouched(true);
                  setSecondaryColor(e.target.value);
                }}
                className="h-9 w-12 cursor-pointer rounded border border-[#d0d5dd]"
              />
              <input
                type="text"
                value={secondaryColor}
                onChange={(e) => {
                  setColorsTouched(true);
                  setSecondaryColor(e.target.value);
                }}
                className="w-full rounded-lg border border-[#d0d5dd] font-mono px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Accent CTA Color</label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="color"
                value={accentColor}
                onChange={(e) => {
                  setColorsTouched(true);
                  setAccentColor(e.target.value);
                }}
                className="h-9 w-12 cursor-pointer rounded border border-[#d0d5dd]"
              />
              <input
                type="text"
                value={accentColor}
                onChange={(e) => {
                  setColorsTouched(true);
                  setAccentColor(e.target.value);
                }}
                className="w-full rounded-lg border border-[#d0d5dd] font-mono px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Typography Pairing</label>
            <select
              value={fontPairingId}
              onChange={(e) => setFontPairingId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm"
            >
              {FONT_PAIRING_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Type Scale</label>
            <select
              value={fontScale}
              onChange={(e) => setFontScale(e.target.value as 'compact' | 'standard' | 'relaxed')}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm"
            >
              <option value="compact">Compact (App / Dense)</option>
              <option value="standard">Standard</option>
              <option value="relaxed">Relaxed (Editorial)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Corner Radius</label>
            <select
              value={borderRadius}
              onChange={(e) =>
                setBorderRadius(e.target.value as 'none' | 'sm' | 'md' | 'lg' | 'full')
              }
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm"
            >
              <option value="none">Sharp (0px)</option>
              <option value="sm">Subtle (4px)</option>
              <option value="md">Balanced (8px)</option>
              <option value="lg">Rounded (14px)</option>
              <option value="full">Pill / Soft</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Color Mode</label>
            <select
              value={colorMode}
              onChange={(e) => setColorMode(e.target.value as 'light' | 'dark' | 'system')}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#344054]">
              Company Story / About Section (min 20 chars if provided)
            </label>
            <textarea
              rows={2}
              value={aboutStory}
              onChange={(e) => setAboutStory(e.target.value)}
              placeholder="Optional background story for the About page or section."
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Custom SEO Title</label>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Auto-generated if left blank"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Custom SEO Meta Description</label>
            <input
              type="text"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="Auto-generated if left blank"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Brand & Website Images */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6">
        <h3 className="text-base font-semibold text-[#14171a]">
          {projectType === 'web-application' ? '6.' : '5.'} Brand &amp; Website Images (Optional)
        </h3>
        <p className="mt-1 text-xs text-[#525c68]">
          Upload PNG, JPEG, WebP, or SVG images (max 2 MB each). Files are stored under{' '}
          <span className="font-mono">{clientId.trim() || '<client-id>'}/</span> and bound automatically into{' '}
          <span className="font-mono">client.config.json</span>.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(
            [
              { slot: 'logo', label: 'Business Logo', hint: 'Header & schema.org logo' },
              { slot: 'hero', label: 'Hero Banner Image', hint: 'Main homepage showcase visual' },
              { slot: 'service', label: 'Primary Offering Image', hint: 'Attached to first offering card' },
              { slot: 'gallery', label: 'Featured Showcase Image', hint: 'Enables Showcase / Gallery section' },
              { slot: 'team', label: 'Team / About Photo', hint: 'Enables About section photography' },
              { slot: 'og', label: 'Open Graph Share Image', hint: 'Social link preview (og:image)' },
            ] as const
          ).map((item) => {
            const queued = queuedImages[item.slot];
            return (
              <div
                key={item.slot}
                className="flex flex-col justify-between rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-[#14171a]">
                    {item.label}
                  </label>
                  <p className="mt-0.5 text-[11px] text-[#525c68]">{item.hint}</p>

                  {queued ? (
                    <div className="mt-3 overflow-hidden rounded-md border border-[#d0d5dd] bg-white">
                      <img
                        src={queued.previewUrl}
                        alt={`${item.label} preview`}
                        className="h-28 w-full object-contain bg-white"
                      />
                      <div className="flex items-center justify-between gap-2 border-t border-[#e4e7ec] px-2.5 py-1.5 text-[11px]">
                        <span className="truncate font-mono text-[#14171a]">
                          {queued.file.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => clearQueuedImage(item.slot)}
                          className="shrink-0 font-semibold text-red-700 hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  ) : (
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={(e) => handleSelectImage(item.slot, e)}
                      className="mt-3 block w-full text-xs text-[#525c68]"
                    />
                  )}
                </div>

                {item.slot === 'gallery' && queued ? (
                  <div className="mt-3 space-y-2 border-t border-[#e4e7ec] pt-2.5">
                    <input
                      type="text"
                      value={galleryTitle}
                      onChange={(e) => setGalleryTitle(e.target.value)}
                      placeholder="Showcase title (optional)"
                      className="w-full rounded border border-[#d0d5dd] bg-white px-2.5 py-1 text-xs"
                    />
                    <input
                      type="text"
                      value={galleryCategory}
                      onChange={(e) => setGalleryCategory(e.target.value)}
                      placeholder="Category"
                      className="w-full rounded border border-[#d0d5dd] bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                ) : null}

                {item.slot === 'team' && queued ? (
                  <div className="mt-3 border-t border-[#e4e7ec] pt-2.5">
                    <input
                      type="text"
                      value={teamCaption}
                      onChange={(e) => setTeamCaption(e.target.value)}
                      placeholder="Photo caption (optional)"
                      className="w-full rounded border border-[#d0d5dd] bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* Package & Billing Metadata */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6">
        <h3 className="text-base font-semibold text-[#14171a]">
          {projectType === 'web-application' ? '7.' : '6.'} Package &amp; Billing Status (Admin Only)
        </h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Client Package Tier</label>
            <select
              value={packageTier}
              onChange={(e) => setPackageTier(e.target.value as ClientPackageTier)}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm"
            >
              <option value="starter">Starter</option>
              <option value="growth">Growth</option>
              <option value="pro">Pro</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Initial Payment Status</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as ClientPaymentStatus)}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm"
            >
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="paused">Paused</option>
            </select>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3 border-t border-[#e4e7ec] pt-5">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#d0d5dd] bg-white px-4 py-2.5 text-sm font-medium text-[#344054]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-60"
        >
          {submitting
            ? (submitStatusText ?? 'Generating Project...')
            : 'Generate Configuration & Create Client'}
        </button>
      </div>
    </form>
  );
}
