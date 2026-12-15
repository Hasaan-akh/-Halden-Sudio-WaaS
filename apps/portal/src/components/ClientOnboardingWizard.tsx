'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type {
  ClientAssetCategory,
  ClientAssetRecord,
  ClientPackageTier,
  ClientPaymentStatus,
  LeadHandlingMode,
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

const MULTI_PAGE_OPTIONS: Array<{ key: WebsitePageKey; label: string; path: string }> = [
  { key: 'about', label: 'About Us', path: '/about' },
  { key: 'services', label: 'Services Overview & Details', path: '/services' },
  { key: 'projects', label: 'Projects & Gallery', path: '/projects' },
  { key: 'reviews', label: 'Reviews & Testimonials', path: '/reviews' },
  { key: 'contact', label: 'Contact & Hours', path: '/contact' },
  { key: 'estimate', label: 'Request Estimate', path: '/estimate' },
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
  const [businessName, setBusinessName] = useState('');
  const [clientId, setClientId] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [legalName, setLegalName] = useState('');
  const [primaryDomain, setPrimaryDomain] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [establishedYear, setEstablishedYear] = useState('');

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [leadMode, setLeadMode] = useState<LeadHandlingMode>('whatsapp');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappPrefillIntro, setWhatsappPrefillIntro] = useState('');
  const [manualInstructions, setManualInstructions] = useState('');
  const [leadRecipientEmail, setLeadRecipientEmail] = useState('');

  const [structureMode, setStructureMode] = useState<WebsiteStructureMode>('single-page');
  const [enabledPages, setEnabledPages] = useState<WebsitePageKey[]>([
    'home',
    'about',
    'services',
    'projects',
    'reviews',
    'contact',
    'estimate',
  ]);
  const [generateServiceDetailPages, setGenerateServiceDetailPages] = useState(true);

  const [primaryColor, setPrimaryColor] = useState('#1b4332');
  const [secondaryColor, setSecondaryColor] = useState('#2d6a4f');
  const [accentColor, setAccentColor] = useState('#b45309');

  const [aboutStory, setAboutStory] = useState('');
  const [areaName, setAreaName] = useState('');
  const [areaState, setAreaState] = useState('');
  const [areaZips, setAreaZips] = useState('');

  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  const [packageTier, setPackageTier] = useState<ClientPackageTier>('starter');
  const [paymentStatus, setPaymentStatus] = useState<ClientPaymentStatus>('pending');

  const [queuedImages, setQueuedImages] = useState<
    Partial<Record<OnboardingImageSlot, QueuedOnboardingImage>>
  >({});
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryCategory, setGalleryCategory] = useState('Landscaping');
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
      const slug = toSlug(val);
      setClientId(slug);
    }
  }

  function togglePage(key: WebsitePageKey) {
    setEnabledPages((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIssues([]);
    setSubmitting(true);
    setSubmitStatusText('Creating client configuration...');

    const primaryAreaName = areaName.trim() || city.trim();
    const primaryAreaState = areaState.trim() || stateCode.trim();
    const parsedZips = areaZips
      .split(',')
      .map((z) => z.trim())
      .filter(Boolean);
    const hasTeamImage = Boolean(queuedImages.team);
    const effectiveAboutStory =
      aboutStory.trim() ||
      (hasTeamImage
        ? `${businessName.trim() || 'Our landscaping team'} serves homeowners and commercial properties in ${city.trim()}, ${stateCode.trim()} with dependable lawn care and outdoor living craftsmanship.`
        : '');

    const onboardingPayload = {
      clientId: clientId.trim(),
      businessName: businessName.trim(),
      legalName: legalName.trim() || undefined,
      industry: 'us-landscaping',
      tagline: tagline.trim() || undefined,
      description: description.trim(),
      licenseNumber: licenseNumber.trim() || undefined,
      establishedYear: establishedYear.trim() ? Number(establishedYear) : undefined,
      primaryDomain: primaryDomain.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: {
        street: street.trim() || undefined,
        city: city.trim(),
        state: stateCode.trim(),
        postalCode: postalCode.trim() || undefined,
        country: 'US',
      },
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
          background: '#ffffff',
          surface: '#f6f7f4',
          text: '#111827',
          mutedText: '#4b5563',
        },
        colorMode: 'light',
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
        enableLeadForm: true,
        enableTestimonials: false,
        enableGallery: Boolean(queuedImages.gallery),
      },
    };

    try {
      let workingClient = createdClientRef;
      if (!workingClient || workingClient.clientId !== clientId.trim()) {
        const response = await fetch('/api/admin/clients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            onboarding: onboardingPayload,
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
              title: galleryTitle.trim() || `${nextConfig.business.displayName} Featured Project`,
              category: galleryCategory.trim() || 'Landscaping',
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
      setError('Network error while creating client configuration.');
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
            Guided Client Onboarding
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#14171a]">
            Create New Landscaping Client
          </h2>
          <p className="mt-1 text-sm text-[#525c68]">
            Generates a validated, tenant-isolated client configuration without manual JSON edits.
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

      {/* Section 1: Business Identity */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6">
        <h3 className="text-base font-semibold text-[#14171a]">1. Business Identity &amp; Domain</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Business Display Name *</label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => handleBusinessNameChange(e.target.value)}
              placeholder="e.g. Blue Ridge Lawns"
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
              placeholder="blue-ridge-lawns"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] font-mono px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Legal Entity Name</label>
            <input
              type="text"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="e.g. Blue Ridge Lawns LLC"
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
              placeholder="blueridgelawns.com"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Residential Lawn Care & Custom Stonework"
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
                placeholder="2018"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344054]">License Number</label>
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
              placeholder="Describe the services, neighborhoods served, and core strengths."
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Contact & Lead Handling */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6">
        <h3 className="text-base font-semibold text-[#14171a]">2. Contact &amp; Lead Handling</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Public Phone *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(828) 555-0190"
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
              placeholder="Optional"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">City *</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Asheville"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#344054]">State *</label>
              <input
                type="text"
                required
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                placeholder="NC"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344054]">ZIP Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="28801"
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-[#e4e7ec] pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#525c68]">
            Lead Capture Handling Mode
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-4">
            {(
              [
                {
                  mode: 'whatsapp',
                  title: 'WhatsApp (Recommended)',
                  desc: 'Pre-filled message opens WhatsApp directly to client number. No email provider needed.',
                },
                {
                  mode: 'both',
                  title: 'WhatsApp + Email Form',
                  desc: 'Lets website visitors toggle between WhatsApp and online estimate form.',
                },
                {
                  mode: 'email',
                  title: 'Email / Webhook Form',
                  desc: 'Submits leads to Cloudflare Pages /api/leads routing.',
                },
                {
                  mode: 'manual',
                  title: 'Manual Phone & Email',
                  desc: 'Shows direct click-to-call and email instructions without form.',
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
                  placeholder="+1 (828) 555-0190"
                  className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
                />
                <p className="mt-1 text-xs text-[#525c68]">
                  Used strictly on this client&rsquo;s site; kept separate from Halden Studio numbers.
                </p>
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
                  className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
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
                placeholder="Call our office line between 8 AM and 5 PM to book a walkthrough."
                className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
              />
            </div>
          ) : null}
        </div>
      </section>

      {/* Section 3: Structure, Service Areas & Branding */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6">
        <h3 className="text-base font-semibold text-[#14171a]">
          3. Website Structure, Service Areas &amp; Brand Colors
        </h3>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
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
              All enabled sections on `/` with smooth anchor navigation (`#services`, `#estimate`). Ideal for Starter launches.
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
            <p className="text-sm font-semibold text-[#14171a]">Multi-Page Static Website</p>
            <p className="mt-1 text-xs text-[#525c68]">
              Separate SEO-optimized routes (`/`, `/about`, `/services`, `/services/&lt;id&gt;`, `/contact`, `/estimate`).
            </p>
          </button>
        </div>

        {structureMode === 'multi-page' ? (
          <div className="mt-4 rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525c68]">
              Enabled Static Pages
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {MULTI_PAGE_OPTIONS.map((page) => (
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
              <span>Generate dedicated detail routes for each service (`/services/&lt;id&gt;`)</span>
            </label>
          </div>
        ) : null}

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Primary Service Area *</label>
            <input
              type="text"
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              placeholder="Defaults to City above"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Area State / Region</label>
            <input
              type="text"
              value={areaState}
              onChange={(e) => setAreaState(e.target.value)}
              placeholder="Defaults to State above"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Postal Codes (comma-separated)</label>
            <input
              type="text"
              value={areaZips}
              onChange={(e) => setAreaZips(e.target.value)}
              placeholder="28801, 28803"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Primary Brand Color</label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-[#d0d5dd]"
              />
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-full rounded-lg border border-[#d0d5dd] font-mono px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Secondary Brand Color</label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-[#d0d5dd]"
              />
              <input
                type="text"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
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
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-[#d0d5dd]"
              />
              <input
                type="text"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-full rounded-lg border border-[#d0d5dd] font-mono px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#344054]">
              Company Story / About Section (min 20 chars if provided)
            </label>
            <textarea
              rows={2}
              value={aboutStory}
              onChange={(e) => setAboutStory(e.target.value)}
              placeholder="Optional background story for the About page or section."
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Custom SEO Title</label>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Auto-generated if left blank"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Custom SEO Meta Description</label>
            <input
              type="text"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="Auto-generated if left blank"
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Section 4: Brand & Website Images */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6">
        <h3 className="text-base font-semibold text-[#14171a]">
          4. Brand &amp; Website Images (Optional)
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
              { slot: 'hero', label: 'Hero Banner Image', hint: 'Main homepage showcase photo' },
              { slot: 'service', label: 'Primary Service Image', hint: 'Attached to first service card' },
              { slot: 'gallery', label: 'Featured Gallery Project', hint: 'Enables Projects / Gallery showcase' },
              { slot: 'team', label: 'Team / About Photo', hint: 'Enables About section team photo' },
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
                      placeholder="Project title (optional)"
                      className="w-full rounded border border-[#d0d5dd] bg-white px-2.5 py-1 text-xs"
                    />
                    <input
                      type="text"
                      value={galleryCategory}
                      onChange={(e) => setGalleryCategory(e.target.value)}
                      placeholder="Category (e.g. Hardscaping)"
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

      {/* Section 5: Package & Payment Metadata */}
      <section className="rounded-xl border border-[#e4e7ec] bg-white p-6">
        <h3 className="text-base font-semibold text-[#14171a]">5. Package &amp; Billing Status (Admin Only)</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Client Package Tier</label>
            <select
              value={packageTier}
              onChange={(e) => setPackageTier(e.target.value as ClientPackageTier)}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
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
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm focus:border-[#1b4332] focus:outline-none"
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
            ? (submitStatusText ?? 'Generating Client...')
            : 'Generate Configuration & Create Client'}
        </button>
      </div>
    </form>
  );
}
