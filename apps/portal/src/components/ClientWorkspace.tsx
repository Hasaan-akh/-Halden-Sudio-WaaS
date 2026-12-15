'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  buildDefaultLandscapingPages,
  buildLandscapingNavigation,
  type LandscapingClientConfig,
} from '@halden-studio/industries';
import type {
  ClientAssetCategory,
  ClientAssetRecord,
  ClientPackageTier,
  ClientPaymentStatus,
  LeadHandlingMode,
  ServiceItem,
  WebsitePageKey,
  WebsiteStructureMode,
} from '@halden-studio/shared-types';
import {
  assignAssetToSlotInConfig,
  describeAssetUsage,
  type AssetAssignmentTarget,
} from '@/lib/asset-refs';
import { rewriteAssetSrcForPreview } from '@/lib/preview';
import type { PortalClientDTO, PortalValidationReport } from './types';

export interface ClientWorkspaceProps {
  client: PortalClientDTO;
  onUpdated: (client: PortalClientDTO) => void;
  onBack: () => void;
}

type WorkspaceTab = 'editor' | 'assets' | 'preview' | 'billing' | 'deploy';

const PAGE_LABELS: Array<{ key: WebsitePageKey; label: string; path: string }> = [
  { key: 'home', label: 'Home', path: '/' },
  { key: 'about', label: 'About', path: '/about' },
  { key: 'services', label: 'Services', path: '/services' },
  { key: 'projects', label: 'Projects', path: '/projects' },
  { key: 'reviews', label: 'Reviews', path: '/reviews' },
  { key: 'contact', label: 'Contact', path: '/contact' },
  { key: 'estimate', label: 'Estimate', path: '/estimate' },
];

export function ClientWorkspace({
  client,
  onUpdated,
  onBack,
}: ClientWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('editor');
  const [draftConfig, setDraftConfig] = useState<LandscapingClientConfig>(
    structuredClone(client.config)
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [showJsonInspector, setShowJsonInspector] = useState(false);

  // Assets state
  const [assetCategory, setAssetCategory] = useState<ClientAssetCategory>('hero');
  const [autoBindOnUpload, setAutoBindOnUpload] = useState(true);
  const [uploadServiceId, setUploadServiceId] = useState<string>(
    client.config.services[0]?.id ?? ''
  );
  const [selectedServiceByAsset, setSelectedServiceByAsset] = useState<Record<string, string>>({});
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [replacingAssetId, setReplacingAssetId] = useState<string | null>(null);

  // Preview state
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewRoute, setPreviewRoute] = useState<string>(client.previewRoutes[0] ?? '/');
  const [previewNonce, setPreviewNonce] = useState(0);

  // Billing state
  const [packageTier, setPackageTier] = useState<ClientPackageTier>(client.admin.packageTier);
  const [paymentStatus, setPaymentStatus] = useState<ClientPaymentStatus>(
    client.admin.paymentStatus
  );
  const [paymentNotes, setPaymentNotes] = useState(client.admin.paymentNotes ?? '');
  const [cfProjectName, setCfProjectName] = useState(
    client.admin.cloudflareProjectName ?? client.clientId
  );

  // Validate / Build / Deploy state
  const [validationReport, setValidationReport] = useState<PortalValidationReport | null>(null);
  const [buildLog, setBuildLog] = useState<string | null>(client.admin.lastDeployLog ?? null);
  const [generatedFiles, setGeneratedFiles] = useState<string[]>([]);
  const [runningValidate, setRunningValidate] = useState(false);
  const [runningBuild, setRunningBuild] = useState(false);
  const [deployApproved, setDeployApproved] = useState(false);
  const [runningDeploy, setRunningDeploy] = useState(false);

  async function saveConfigChanges(
    nextConfig: LandscapingClientConfig,
    successText = 'Configuration saved and validated.'
  ) {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/clients/${client.clientId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: nextConfig }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        client?: PortalClientDTO;
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };
      if (!res.ok || !data.client) {
        const detail = data.issues?.map((i) => `${i.path}: ${i.message}`).join('; ');
        setFeedback({
          type: 'error',
          text: detail ? `${data.error} (${detail})` : (data.error ?? 'Save failed.'),
        });
        return;
      }
      setDraftConfig(structuredClone(data.client.config));
      onUpdated(data.client);
      setPreviewNonce((n) => n + 1);
      setFeedback({ type: 'success', text: successText });
    } catch {
      setFeedback({ type: 'error', text: 'Network error while saving configuration.' });
    } finally {
      setSaving(false);
    }
  }

  function handleStructureModeChange(mode: WebsiteStructureMode) {
    const pages =
      mode === 'multi-page'
        ? draftConfig.website.structure?.pages && draftConfig.website.structure.pages.length > 0
          ? draftConfig.website.structure.pages
          : buildDefaultLandscapingPages({
              businessName: draftConfig.business.displayName,
              city: draftConfig.contact.address?.city ?? 'Local',
              state: draftConfig.contact.address?.state ?? 'US',
              includeGallery: draftConfig.website.features.enableGallery,
              includeTestimonials: draftConfig.website.features.enableTestimonials,
            })
        : [];

    const navigation = buildLandscapingNavigation({
      mode,
      pages,
      enabledSections: draftConfig.website.sections.enabledSections,
      enableLeadForm: draftConfig.website.features.enableLeadForm,
      ctaLabel: draftConfig.website.navigation.primaryCta?.label ?? 'Free Estimate',
    });

    setDraftConfig({
      ...draftConfig,
      website: {
        ...draftConfig.website,
        structure: {
          mode,
          pages,
          generateServiceDetailPages:
            draftConfig.website.structure?.generateServiceDetailPages ?? true,
        },
        navigation,
      },
    });
  }

  function handleToggleMultiPage(key: WebsitePageKey) {
    if (key === 'home') return;
    const existingPages =
      draftConfig.website.structure?.pages && draftConfig.website.structure.pages.length > 0
        ? draftConfig.website.structure.pages
        : buildDefaultLandscapingPages({
            businessName: draftConfig.business.displayName,
            city: draftConfig.contact.address?.city ?? 'Local',
            state: draftConfig.contact.address?.state ?? 'US',
          });

    const updatedPages = existingPages.map((page) =>
      page.key === key ? { ...page, enabled: !page.enabled } : page
    );

    const navigation = buildLandscapingNavigation({
      mode: 'multi-page',
      pages: updatedPages,
      enabledSections: draftConfig.website.sections.enabledSections,
      enableLeadForm: draftConfig.website.features.enableLeadForm,
      ctaLabel: draftConfig.website.navigation.primaryCta?.label ?? 'Free Estimate',
    });

    setDraftConfig({
      ...draftConfig,
      website: {
        ...draftConfig.website,
        structure: {
          mode: 'multi-page',
          pages: updatedPages,
          generateServiceDetailPages:
            draftConfig.website.structure?.generateServiceDetailPages ?? true,
        },
        navigation,
      },
    });
  }

  async function handleAssetUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.querySelector<HTMLInputElement>('input[type="file"]');
    const file = input?.files?.[0];
    if (!file) {
      setFeedback({ type: 'error', text: 'Select an image file before uploading.' });
      return;
    }

    setUploadingAsset(true);
    setFeedback(null);
    const body = new FormData();
    body.set('file', file);
    body.set('category', assetCategory);

    try {
      const res = await fetch(`/api/admin/clients/${client.clientId}/assets`, {
        method: 'POST',
        body,
      });
      const data = (await res.json().catch(() => ({}))) as {
        asset?: ClientAssetRecord;
        client?: PortalClientDTO;
        error?: string;
      };
      if (!res.ok || !data.asset) {
        setFeedback({ type: 'error', text: data.error ?? 'Upload failed.' });
        return;
      }

      const uploadedAsset = data.asset;
      if (data.client) {
        onUpdated(data.client);
      }

      if (autoBindOnUpload && assetCategory !== 'other') {
        const targetServiceId =
          uploadServiceId || draftConfig.services[0]?.id || '';
        let target: AssetAssignmentTarget | null = null;
        if (assetCategory === 'logo') target = { type: 'logo' };
        else if (assetCategory === 'hero') target = { type: 'hero' };
        else if (assetCategory === 'og') target = { type: 'og' };
        else if (assetCategory === 'gallery') target = { type: 'gallery' };
        else if (assetCategory === 'team') target = { type: 'team' };
        else if (assetCategory === 'service' && targetServiceId) {
          target = { type: 'service', serviceId: targetServiceId };
        }

        if (target) {
          const next = assignAssetToSlotInConfig(draftConfig, uploadedAsset, target);
          await saveConfigChanges(
            next,
            `Uploaded ${uploadedAsset.filename} and bound to ${assetCategory}.`
          );
          form.reset();
          return;
        }
      }

      if (!data.client) {
        const refreshed = await fetch(`/api/admin/clients/${client.clientId}`);
        if (refreshed.ok) {
          const refreshedJson = (await refreshed.json()) as { client: PortalClientDTO };
          onUpdated(refreshedJson.client);
        }
      }
      form.reset();
      setFeedback({
        type: 'success',
        text: `Uploaded ${uploadedAsset.filename} to ${client.clientId}/${uploadedAsset.category}.`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Network error uploading asset.' });
    } finally {
      setUploadingAsset(false);
    }
  }

  async function handleReplaceAsset(
    oldAsset: ClientAssetRecord,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setReplacingAssetId(oldAsset.id);
    setFeedback(null);

    const body = new FormData();
    body.set('file', file);
    body.set('category', oldAsset.category);
    body.set('replaceAssetId', oldAsset.id);

    try {
      const res = await fetch(`/api/admin/clients/${client.clientId}/assets`, {
        method: 'POST',
        body,
      });
      const data = (await res.json().catch(() => ({}))) as {
        asset?: ClientAssetRecord;
        client?: PortalClientDTO;
        error?: string;
      };
      if (!res.ok || !data.asset) {
        setFeedback({ type: 'error', text: data.error ?? 'Failed to replace asset.' });
        return;
      }

      if (data.client) {
        setDraftConfig(structuredClone(data.client.config));
        onUpdated(data.client);
        setPreviewNonce((n) => n + 1);
      }
      setFeedback({
        type: 'success',
        text: `Replaced ${oldAsset.filename} with ${data.asset.filename} and updated client.config.json.`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Network error replacing asset.' });
    } finally {
      setReplacingAssetId(null);
    }
  }

  async function handleDeleteAsset(assetId: string) {
    setFeedback(null);
    const res = await fetch(
      `/api/admin/clients/${client.clientId}/assets?assetId=${encodeURIComponent(assetId)}`,
      { method: 'DELETE' }
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      client?: PortalClientDTO;
      error?: string;
    };
    if (res.ok) {
      if (data.client) {
        setDraftConfig(structuredClone(data.client.config));
        onUpdated(data.client);
        setPreviewNonce((n) => n + 1);
      } else {
        const refreshed = await fetch(`/api/admin/clients/${client.clientId}`);
        if (refreshed.ok) {
          const refreshedJson = (await refreshed.json()) as { client: PortalClientDTO };
          setDraftConfig(structuredClone(refreshedJson.client.config));
          onUpdated(refreshedJson.client);
          setPreviewNonce((n) => n + 1);
        }
      }
      setFeedback({
        type: 'success',
        text: 'Asset deleted and any matching config references were cleaned up.',
      });
    } else {
      setFeedback({ type: 'error', text: data.error ?? 'Unable to delete asset.' });
    }
  }

  async function assignAssetToConfig(
    asset: Pick<ClientAssetRecord, 'publicUrl' | 'filename'>,
    target: AssetAssignmentTarget
  ) {
    try {
      const next = assignAssetToSlotInConfig(draftConfig, asset, target);
      const label =
        target.type === 'service'
          ? `Service (${target.serviceId})`
          : target.type === 'gallery'
            ? 'Gallery'
            : target.type === 'team'
              ? 'Team / About'
              : target.type.toUpperCase();
      await saveConfigChanges(next, `Assigned ${asset.filename} to ${label}.`);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to bind asset.',
      });
    }
  }

  async function unlinkSingleSlot(slot: 'logo' | 'hero' | 'og') {
    const next = structuredClone(draftConfig);
    if (slot === 'logo') {
      next.business.logo = undefined;
    } else if (slot === 'hero' && next.website.sections.hero) {
      next.website.sections.hero.backgroundImage = undefined;
    } else if (slot === 'og') {
      next.seo.openGraphImage = undefined;
    }
    await saveConfigChanges(next, `Removed ${slot.toUpperCase()} image reference.`);
  }

  async function removeServiceImage(serviceId: string) {
    const next = structuredClone(draftConfig);
    next.services = next.services.map((svc) =>
      svc.id === serviceId ? { ...svc, image: undefined } : svc
    );
    await saveConfigChanges(next, `Removed image from service "${serviceId}".`);
  }

  async function removeGalleryEntry(galleryId: string) {
    const next = structuredClone(draftConfig);
    next.gallery = next.gallery.filter((item) => item.id !== galleryId);
    if (
      next.gallery.length === 0 &&
      next.industryConfig.gallery.projectSpotlights.length === 0
    ) {
      next.website.features.enableGallery = false;
    }
    await saveConfigChanges(next, 'Removed gallery project.');
  }

  async function removeTeamPhoto(index: number) {
    const next = structuredClone(draftConfig);
    if (!next.website.sections.about?.teamPhotos) return;
    const remaining = next.website.sections.about.teamPhotos.filter((_, idx) => idx !== index);
    next.website.sections.about.teamPhotos = remaining.length > 0 ? remaining : undefined;
    await saveConfigChanges(next, 'Removed team photo.');
  }

  async function handleSaveBilling(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/clients/${client.clientId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admin: {
            packageTier,
            paymentStatus,
            paymentNotes: paymentNotes.trim() || undefined,
            cloudflareProjectName: cfProjectName.trim() || client.clientId,
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        client?: PortalClientDTO;
        error?: string;
      };
      if (!res.ok || !data.client) {
        setFeedback({ type: 'error', text: data.error ?? 'Failed to save billing metadata.' });
        return;
      }
      onUpdated(data.client);
      setFeedback({ type: 'success', text: 'Package and payment metadata updated.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleValidate() {
    setRunningValidate(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/clients/${client.clientId}/validate`, {
        method: 'POST',
      });
      const data = (await res.json()) as { validation?: PortalValidationReport; error?: string };
      if (data.validation) {
        setValidationReport(data.validation);
      } else {
        setFeedback({ type: 'error', text: data.error ?? 'Validation failed.' });
      }
    } finally {
      setRunningValidate(false);
    }
  }

  async function handleBuild() {
    setRunningBuild(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/clients/${client.clientId}/build`, {
        method: 'POST',
      });
      const data = (await res.json().catch(() => ({}))) as {
        build?: {
          outputDir: string;
          generatedFiles: string[];
          admin: PortalClientDTO['admin'];
          log: string;
        };
        error?: string;
      };
      if (!res.ok || !data.build) {
        setFeedback({ type: 'error', text: data.error ?? 'Static build failed.' });
        return;
      }
      setBuildLog(data.build.log);
      setGeneratedFiles(data.build.generatedFiles);
      onUpdated({ ...client, admin: data.build.admin });
      setFeedback({
        type: 'success',
        text: `Built static export at ${data.build.outputDir} (${data.build.generatedFiles.length} HTML/SEO files).`,
      });
    } finally {
      setRunningBuild(false);
    }
  }

  async function handleDeploy() {
    setRunningDeploy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/clients/${client.clientId}/deploy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approved: deployApproved }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        deploy?: {
          deployed: boolean;
          message: string;
          log: string;
          admin: PortalClientDTO['admin'];
        };
        error?: string;
      };
      if (data.deploy) {
        setBuildLog(data.deploy.log);
        onUpdated({ ...client, admin: data.deploy.admin });
      }
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error ?? 'Deployment not completed.' });
        return;
      }
      setFeedback({
        type: 'success',
        text: data.deploy?.message ?? 'Deployment completed.',
      });
    } finally {
      setRunningDeploy(false);
    }
  }

  function addServiceRow() {
    const idx = draftConfig.services.length + 1;
    const newItem: ServiceItem = {
      id: `service-${idx}`,
      title: `Landscape Service ${idx}`,
      shortDescription: 'Custom outdoor property maintenance and installation tailored to your yard.',
      category: 'Landscaping',
      featured: false,
      cta: {
        label: 'Request Quote',
        href: draftConfig.website.structure?.mode === 'multi-page' ? '/estimate' : '#estimate',
      },
    };
    setDraftConfig({
      ...draftConfig,
      services: [...draftConfig.services, newItem],
    });
  }

  const structureMode = draftConfig.website.structure?.mode ?? 'single-page';
  const leadMode = draftConfig.contact.leadHandling?.mode ?? 'email';
  const effectivePreviewRoute = client.previewRoutes.includes(previewRoute)
    ? previewRoute
    : (client.previewRoutes[0] ?? '/');
  const previewSrc = `/preview/${client.clientId}${effectivePreviewRoute === '/' ? '' : effectivePreviewRoute}?v=${previewNonce}`;

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e4e7ec] pb-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-medium text-[#525c68] hover:text-[#14171a]"
          >
            &larr; All Clients
          </button>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#14171a]">
              {client.config.business.displayName}
            </h2>
            <span className="font-mono text-xs text-[#525c68]">{client.clientId}</span>
            <span className="font-mono text-xs text-[#525c68]">· {client.config.website.primaryDomain}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className="rounded-lg border border-[#d0d5dd] bg-white px-3.5 py-2 text-xs font-semibold text-[#14171a] hover:bg-[#f9fafb]"
          >
            Preview Website
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('deploy')}
            className="rounded-lg bg-[#1b4332] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
          >
            Validate &amp; Build
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-1 border-b border-[#e4e7ec]">
        {(
          [
            { id: 'editor', label: 'Info & Structure' },
            { id: 'assets', label: `Assets (${client.assets.length})` },
            { id: 'preview', label: 'Live Preview' },
            { id: 'billing', label: 'Package & Billing' },
            { id: 'deploy', label: 'Validate & Deploy' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-[#1b4332] text-[#1b4332]'
                : 'border-transparent text-[#525c68] hover:text-[#14171a]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-950'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* TAB 1: INFO & STRUCTURE EDITOR */}
      {activeTab === 'editor' ? (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Business Info */}
            <div className="rounded-xl border border-[#e4e7ec] bg-white p-6 space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#525c68]">
                Business Identity
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">Display Name</label>
                  <input
                    type="text"
                    value={draftConfig.business.displayName}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        business: { ...draftConfig.business, displayName: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">Primary Domain</label>
                  <input
                    type="text"
                    value={draftConfig.website.primaryDomain}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        website: { ...draftConfig.website, primaryDomain: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">Phone</label>
                  <input
                    type="tel"
                    value={draftConfig.contact.phone}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        contact: { ...draftConfig.contact, phone: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">Public Email</label>
                  <input
                    type="email"
                    value={draftConfig.contact.email}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        contact: { ...draftConfig.contact, email: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#344054]">Description</label>
                <textarea
                  rows={3}
                  value={draftConfig.business.description}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      business: { ...draftConfig.business, description: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Lead Handling & Branding */}
            <div className="rounded-xl border border-[#e4e7ec] bg-white p-6 space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#525c68]">
                Lead Handling &amp; Brand Theme
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">Lead Mode</label>
                  <select
                    value={leadMode}
                    onChange={(e) => {
                      const mode = e.target.value as LeadHandlingMode;
                      setDraftConfig({
                        ...draftConfig,
                        contact: {
                          ...draftConfig.contact,
                          leadHandling: {
                            ...draftConfig.contact.leadHandling,
                            mode,
                          },
                        },
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm"
                  >
                    <option value="whatsapp">WhatsApp (Recommended Phase 1)</option>
                    <option value="both">WhatsApp + Online Form</option>
                    <option value="email">Online Email / Webhook Form</option>
                    <option value="manual">Manual Phone &amp; Email</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">WhatsApp Number</label>
                  <input
                    type="tel"
                    value={draftConfig.contact.leadHandling?.whatsappNumber ?? ''}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        contact: {
                          ...draftConfig.contact,
                          leadHandling: {
                            mode: draftConfig.contact.leadHandling?.mode ?? 'whatsapp',
                            ...draftConfig.contact.leadHandling,
                            whatsappNumber: e.target.value || undefined,
                          },
                        },
                      })
                    }
                    placeholder="+1 (555) 000-0000"
                    className="mt-1 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">Primary</label>
                  <input
                    type="color"
                    value={draftConfig.branding.colors.primary}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        branding: {
                          ...draftConfig.branding,
                          colors: { ...draftConfig.branding.colors, primary: e.target.value },
                        },
                      })
                    }
                    className="mt-1 h-9 w-full cursor-pointer rounded border border-[#d0d5dd]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">Secondary</label>
                  <input
                    type="color"
                    value={draftConfig.branding.colors.secondary}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        branding: {
                          ...draftConfig.branding,
                          colors: { ...draftConfig.branding.colors, secondary: e.target.value },
                        },
                      })
                    }
                    className="mt-1 h-9 w-full cursor-pointer rounded border border-[#d0d5dd]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">Accent</label>
                  <input
                    type="color"
                    value={draftConfig.branding.colors.accent}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        branding: {
                          ...draftConfig.branding,
                          colors: { ...draftConfig.branding.colors, accent: e.target.value },
                        },
                      })
                    }
                    className="mt-1 h-9 w-full cursor-pointer rounded border border-[#d0d5dd]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#344054]">SEO Meta Title</label>
                <input
                  type="text"
                  value={draftConfig.seo.defaultTitle}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      seo: { ...draftConfig.seo, defaultTitle: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Website Structure Switcher */}
          <div className="rounded-xl border border-[#e4e7ec] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#525c68]">
                  Website Structure Mode
                </h3>
                <p className="mt-1 text-xs text-[#525c68]">
                  Switch between Single-Page anchor layout and Multi-Page static routes (`/about`, `/services`, `/services/&lt;id&gt;`, `/contact`, `/estimate`).
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-[#d0d5dd] bg-[#f9fafb] p-0.5">
                <button
                  type="button"
                  onClick={() => handleStructureModeChange('single-page')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${
                    structureMode === 'single-page'
                      ? 'bg-[#1b4332] text-white'
                      : 'text-[#525c68]'
                  }`}
                >
                  Single-Page
                </button>
                <button
                  type="button"
                  onClick={() => handleStructureModeChange('multi-page')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${
                    structureMode === 'multi-page'
                      ? 'bg-[#1b4332] text-white'
                      : 'text-[#525c68]'
                  }`}
                >
                  Multi-Page
                </button>
              </div>
            </div>

            {structureMode === 'multi-page' ? (
              <div className="mt-4 grid gap-2 border-t border-[#e4e7ec] pt-4 sm:grid-cols-4">
                {PAGE_LABELS.map((p) => {
                  const configuredPage = draftConfig.website.structure?.pages.find(
                    (item) => item.key === p.key
                  );
                  const isEnabled = configuredPage?.enabled ?? p.key === 'home';
                  return (
                    <label key={p.key} className="flex items-center gap-2 text-sm text-[#14171a]">
                      <input
                        type="checkbox"
                        disabled={p.key === 'home'}
                        checked={isEnabled}
                        onChange={() => handleToggleMultiPage(p.key)}
                        className="h-4 w-4 accent-[#1b4332]"
                      />
                      <span>
                        {p.label} <span className="font-mono text-xs text-[#525c68]">{p.path}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Services Quick Editor */}
          <div className="rounded-xl border border-[#e4e7ec] bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#525c68]">
                Services ({draftConfig.services.length})
              </h3>
              <button
                type="button"
                onClick={addServiceRow}
                className="rounded-lg border border-[#d0d5dd] px-3 py-1.5 text-xs font-semibold text-[#14171a] hover:bg-[#f9fafb]"
              >
                + Add Service
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {draftConfig.services.map((svc, idx) => (
                <div
                  key={svc.id}
                  className="grid gap-3 rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-3.5 md:grid-cols-12"
                >
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-semibold text-[#525c68]">Title</label>
                    <input
                      type="text"
                      value={svc.title}
                      onChange={(e) => {
                        const updated = [...draftConfig.services];
                        updated[idx] = { ...svc, title: e.target.value };
                        setDraftConfig({ ...draftConfig, services: updated });
                      }}
                      className="mt-1 w-full rounded border border-[#d0d5dd] bg-white px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div className="md:col-span-6">
                    <label className="block text-[11px] font-semibold text-[#525c68]">
                      Short Description
                    </label>
                    <input
                      type="text"
                      value={svc.shortDescription}
                      onChange={(e) => {
                        const updated = [...draftConfig.services];
                        updated[idx] = { ...svc, shortDescription: e.target.value };
                        setDraftConfig({ ...draftConfig, services: updated });
                      }}
                      className="mt-1 w-full rounded border border-[#d0d5dd] bg-white px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div className="flex items-end justify-between gap-2 md:col-span-2">
                    {svc.image ? (
                      <img
                        src={rewriteAssetSrcForPreview(client.clientId, svc.image.src)}
                        alt={svc.image.alt}
                        className="h-9 w-12 rounded border border-[#d0d5dd] object-cover"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAssetCategory('service');
                          setUploadServiceId(svc.id);
                          setActiveTab('assets');
                        }}
                        className="text-[11px] font-medium text-[#1b4332] hover:underline"
                      >
                        + Photo
                      </button>
                    )}
                    {draftConfig.services.length > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftConfig({
                            ...draftConfig,
                            services: draftConfig.services.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs font-medium text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Save & JSON Inspector */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e4e7ec] bg-white p-5">
            <button
              type="button"
              onClick={() => setShowJsonInspector((v) => !v)}
              className="text-xs font-semibold text-[#525c68] hover:text-[#14171a]"
            >
              {showJsonInspector ? 'Hide Generated JSON' : 'Inspect Generated client.config.json'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                saveConfigChanges(
                  draftConfig,
                  'Client configuration saved and validated cleanly.'
                )
              }
              className="rounded-lg bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save & Regenerate Configuration'}
            </button>
          </div>

          {showJsonInspector ? (
            <pre className="max-h-96 overflow-auto rounded-xl border border-[#e4e7ec] bg-[#14171a] p-4 font-mono text-xs text-slate-100">
              {JSON.stringify(draftConfig, null, 2)}
            </pre>
          ) : null}
        </div>
      ) : null}

      {/* TAB 2: ASSETS */}
      {activeTab === 'assets' ? (
        <div className="space-y-6">
          <form
            onSubmit={handleAssetUpload}
            className="rounded-xl border border-[#e4e7ec] bg-white p-6"
          >
            <h3 className="text-base font-semibold text-[#14171a]">
              Upload Client Asset (Tenant-Isolated: {client.clientId}/)
            </h3>
            <p className="mt-1 text-xs text-[#525c68]">
              Accepted formats: PNG, JPEG, WebP, or sanitized SVG up to 2 MB. Images are stored under{' '}
              <span className="font-mono">{client.clientId}/</span> and bound to{' '}
              <span className="font-mono">client.config.json</span>.
            </p>
            <div className="mt-4 flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#344054]">Asset Category</label>
                <select
                  value={assetCategory}
                  onChange={(e) => setAssetCategory(e.target.value as ClientAssetCategory)}
                  className="mt-1 rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm"
                >
                  <option value="logo">Logo</option>
                  <option value="hero">Hero Banner</option>
                  <option value="service">Service Photo</option>
                  <option value="gallery">Gallery Project</option>
                  <option value="team">Team / About Photo</option>
                  <option value="og">OpenGraph Share Image</option>
                  <option value="other">Other</option>
                </select>
              </div>
              {assetCategory === 'service' && draftConfig.services.length > 0 ? (
                <div>
                  <label className="block text-xs font-semibold text-[#344054]">Target Service</label>
                  <select
                    value={uploadServiceId || draftConfig.services[0]?.id || ''}
                    onChange={(e) => setUploadServiceId(e.target.value)}
                    className="mt-1 rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm"
                  >
                    {draftConfig.services.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {svc.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="min-w-56 flex-1">
                <label className="block text-xs font-semibold text-[#344054]">Image File</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  required
                  className="mt-1 block w-full text-sm text-[#525c68]"
                />
              </div>
              <button
                type="submit"
                disabled={uploadingAsset}
                className="rounded-lg bg-[#1b4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-60"
              >
                {uploadingAsset ? 'Uploading...' : 'Upload Asset'}
              </button>
            </div>
            {assetCategory !== 'other' ? (
              <label className="mt-3 flex items-center gap-2 text-xs text-[#344054]">
                <input
                  type="checkbox"
                  checked={autoBindOnUpload}
                  onChange={(e) => setAutoBindOnUpload(e.target.checked)}
                  className="h-4 w-4 accent-[#1b4332]"
                />
                <span>
                  Automatically bind uploaded image to the selected {assetCategory} slot in{' '}
                  <span className="font-mono">client.config.json</span>
                </span>
              </label>
            ) : null}
          </form>

          {/* Current Image Bindings Overview */}
          <div className="rounded-xl border border-[#e4e7ec] bg-white p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#525c68]">
              Active Website Image Bindings
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {(
                [
                  { slot: 'logo', title: 'Logo', asset: draftConfig.business.logo },
                  {
                    slot: 'hero',
                    title: 'Hero Banner',
                    asset: draftConfig.website.sections.hero?.backgroundImage,
                  },
                  { slot: 'og', title: 'Open Graph Share Image', asset: draftConfig.seo.openGraphImage },
                ] as const
              ).map((entry) => (
                <div
                  key={entry.slot}
                  className="flex items-center gap-3 rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-3"
                >
                  <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded border border-[#d0d5dd] bg-white">
                    {entry.asset ? (
                      <img
                        src={rewriteAssetSrcForPreview(client.clientId, entry.asset.src)}
                        alt={entry.asset.alt}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="text-[10px] text-[#525c68]">None</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#14171a]">{entry.title}</p>
                    <p className="truncate font-mono text-[11px] text-[#525c68]">
                      {entry.asset ? entry.asset.src : 'Unassigned'}
                    </p>
                  </div>
                  {entry.asset ? (
                    <button
                      type="button"
                      onClick={() => unlinkSingleSlot(entry.slot)}
                      className="text-xs font-medium text-red-700 hover:underline"
                    >
                      Unlink
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-3">
                <p className="text-xs font-semibold text-[#14171a]">
                  Service Photos ({draftConfig.services.filter((s) => s.image).length}/
                  {draftConfig.services.length})
                </p>
                {draftConfig.services.some((s) => s.image) ? (
                  <ul className="mt-2 space-y-2">
                    {draftConfig.services
                      .filter((s) => s.image)
                      .map((svc) => (
                        <li key={svc.id} className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            <img
                              src={rewriteAssetSrcForPreview(client.clientId, svc.image!.src)}
                              alt={svc.image!.alt}
                              className="h-7 w-9 shrink-0 rounded border border-[#d0d5dd] object-cover"
                            />
                            <span className="truncate">{svc.title}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeServiceImage(svc.id)}
                            className="shrink-0 text-[11px] font-medium text-red-700 hover:underline"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-[#525c68]">No service photos assigned yet.</p>
                )}
              </div>

              <div className="rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-3">
                <p className="text-xs font-semibold text-[#14171a]">
                  Gallery Projects ({draftConfig.gallery.length})
                </p>
                {draftConfig.gallery.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {draftConfig.gallery.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <img
                            src={rewriteAssetSrcForPreview(client.clientId, item.image.src)}
                            alt={item.image.alt}
                            className="h-7 w-9 shrink-0 rounded border border-[#d0d5dd] object-cover"
                          />
                          <span className="truncate">{item.title ?? item.id}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeGalleryEntry(item.id)}
                          className="shrink-0 text-[11px] font-medium text-red-700 hover:underline"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-[#525c68]">No gallery photos added yet.</p>
                )}
              </div>

              <div className="rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-3">
                <p className="text-xs font-semibold text-[#14171a]">
                  Team / About Photos ({draftConfig.website.sections.about?.teamPhotos?.length ?? 0})
                </p>
                {draftConfig.website.sections.about?.teamPhotos &&
                draftConfig.website.sections.about.teamPhotos.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {draftConfig.website.sections.about.teamPhotos.map((photo, idx) => (
                      <li
                        key={`${photo.src}-${idx}`}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <img
                            src={rewriteAssetSrcForPreview(client.clientId, photo.src)}
                            alt={photo.alt}
                            className="h-7 w-9 shrink-0 rounded border border-[#d0d5dd] object-cover"
                          />
                          <span className="truncate">{photo.caption || `Team Photo #${idx + 1}`}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeTeamPhoto(idx)}
                          className="shrink-0 text-[11px] font-medium text-red-700 hover:underline"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-[#525c68]">No team photos added yet.</p>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {client.assets.map((asset) => {
              const usages = describeAssetUsage(draftConfig, asset.publicUrl);
              const selectedServiceId =
                selectedServiceByAsset[asset.id] || draftConfig.services[0]?.id || '';

              return (
                <div
                  key={asset.id}
                  className="flex flex-col justify-between rounded-xl border border-[#e4e7ec] bg-white p-4"
                >
                  <div>
                    <div className="flex h-36 items-center justify-center overflow-hidden rounded-lg border border-[#e4e7ec] bg-[#f9fafb]">
                      <img
                        src={rewriteAssetSrcForPreview(client.clientId, asset.publicUrl)}
                        alt={asset.filename}
                        className="max-h-36 w-full object-contain"
                      />
                    </div>
                    <p className="mt-3 truncate text-sm font-semibold text-[#14171a]">
                      {asset.filename}
                    </p>
                    <p className="font-mono text-xs text-[#525c68]">
                      {asset.category} · {Math.round(asset.sizeBytes / 1024)} KB
                    </p>
                    <p className="mt-1 truncate font-mono text-[11px] text-[#525c68]">
                      {asset.publicUrl}
                    </p>
                    {usages.length > 0 ? (
                      <p className="mt-1.5 text-xs font-medium text-emerald-800">
                        Active in: {usages.join(', ')}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs text-[#525c68]">Not assigned to a section yet</p>
                    )}
                  </div>

                  <div className="mt-3 space-y-2 border-t border-[#e4e7ec] pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => assignAssetToConfig(asset, { type: 'logo' })}
                        className="rounded border border-[#d0d5dd] px-2 py-1 text-xs font-medium hover:bg-[#f9fafb]"
                      >
                        Logo
                      </button>
                      <button
                        type="button"
                        onClick={() => assignAssetToConfig(asset, { type: 'hero' })}
                        className="rounded border border-[#d0d5dd] px-2 py-1 text-xs font-medium hover:bg-[#f9fafb]"
                      >
                        Hero
                      </button>
                      <button
                        type="button"
                        onClick={() => assignAssetToConfig(asset, { type: 'og' })}
                        className="rounded border border-[#d0d5dd] px-2 py-1 text-xs font-medium hover:bg-[#f9fafb]"
                      >
                        OG
                      </button>
                      <button
                        type="button"
                        onClick={() => assignAssetToConfig(asset, { type: 'gallery' })}
                        className="rounded border border-[#d0d5dd] px-2 py-1 text-xs font-medium hover:bg-[#f9fafb]"
                      >
                        + Gallery
                      </button>
                      <button
                        type="button"
                        onClick={() => assignAssetToConfig(asset, { type: 'team' })}
                        className="rounded border border-[#d0d5dd] px-2 py-1 text-xs font-medium hover:bg-[#f9fafb]"
                      >
                        + Team
                      </button>
                    </div>

                    {draftConfig.services.length > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <select
                          value={selectedServiceId}
                          onChange={(e) =>
                            setSelectedServiceByAsset((prev) => ({
                              ...prev,
                              [asset.id]: e.target.value,
                            }))
                          }
                          className="min-w-0 flex-1 rounded border border-[#d0d5dd] bg-white px-2 py-1 text-xs"
                        >
                          {draftConfig.services.map((svc) => (
                            <option key={svc.id} value={svc.id}>
                              {svc.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            assignAssetToConfig(asset, {
                              type: 'service',
                              serviceId: selectedServiceId,
                            })
                          }
                          className="shrink-0 rounded border border-[#d0d5dd] px-2 py-1 text-xs font-medium hover:bg-[#f9fafb]"
                        >
                          Bind Service
                        </button>
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between pt-1">
                      <label className="cursor-pointer text-xs font-medium text-[#1b4332] hover:underline">
                        {replacingAssetId === asset.id ? 'Replacing...' : 'Replace File'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          disabled={replacingAssetId === asset.id}
                          onChange={(e) => handleReplaceAsset(asset, e)}
                          className="sr-only"
                        />
                      </label>
                      {!asset.id.startsWith('existing:') ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteAsset(asset.id)}
                          className="text-xs font-medium text-red-700 hover:underline"
                        >
                          Delete
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* TAB 3: LIVE PREVIEW */}
      {activeTab === 'preview' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e4e7ec] bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#525c68]">
                Viewport
              </span>
              <div className="inline-flex rounded-lg border border-[#d0d5dd] bg-[#f9fafb] p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewViewport('desktop')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    previewViewport === 'desktop'
                      ? 'bg-[#1b4332] text-white'
                      : 'text-[#525c68]'
                  }`}
                >
                  Desktop (1440px)
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    previewViewport === 'mobile'
                      ? 'bg-[#1b4332] text-white'
                      : 'text-[#525c68]'
                  }`}
                >
                  Mobile (390px)
                </button>
              </div>

              <span className="ml-2 text-xs font-semibold uppercase tracking-wider text-[#525c68]">
                Route
              </span>
              <select
                value={effectivePreviewRoute}
                onChange={(e) => setPreviewRoute(e.target.value)}
                className="rounded-lg border border-[#d0d5dd] bg-white px-3 py-1.5 font-mono text-xs"
              >
                {client.previewRoutes.map((route) => (
                  <option key={route} value={route}>
                    {route}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewNonce((n) => n + 1)}
                className="rounded-lg border border-[#d0d5dd] px-3 py-1.5 text-xs font-medium hover:bg-[#f9fafb]"
              >
                Refresh
              </button>
              <a
                href={previewSrc}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-[#1b4332] px-3 py-1.5 text-xs font-semibold text-white no-underline hover:bg-[#143326]"
              >
                Open Fullscreen
              </a>
            </div>
          </div>

          <div className="flex justify-center overflow-auto rounded-xl border border-[#e4e7ec] bg-[#e9ecef] p-4">
            <iframe
              key={previewSrc}
              src={previewSrc}
              title={`${client.config.business.displayName} Live Preview`}
              style={{
                width: previewViewport === 'mobile' ? '390px' : '100%',
                minWidth: previewViewport === 'mobile' ? '390px' : '1024px',
                height: '760px',
              }}
              className="rounded-lg border border-[#d0d5dd] bg-white shadow-sm"
            />
          </div>
        </div>
      ) : null}

      {/* TAB 4: PACKAGE & BILLING */}
      {activeTab === 'billing' ? (
        <form
          onSubmit={handleSaveBilling}
          className="max-w-2xl rounded-xl border border-[#e4e7ec] bg-white p-6 space-y-5"
        >
          <div>
            <h3 className="text-base font-semibold text-[#14171a]">
              Package &amp; Payment Status (Internal Only)
            </h3>
            <p className="mt-1 text-xs text-[#525c68]">
              Stored separately from client.config.json and never emitted into public static builds.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#344054]">Package Tier</label>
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
              <label className="block text-xs font-semibold text-[#344054]">Payment Status</label>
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
          <div>
            <label className="block text-xs font-semibold text-[#344054]">
              Cloudflare Pages Project Name
            </label>
            <input
              type="text"
              value={cfProjectName}
              onChange={(e) => setCfProjectName(e.target.value.toLowerCase())}
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] font-mono px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344054]">Billing / Retainer Notes</label>
            <textarea
              rows={3}
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              placeholder="Invoice dates, deposit status, or domain renewal notes."
              className="mt-1.5 w-full rounded-lg border border-[#d0d5dd] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#1b4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Package & Billing'}
          </button>
        </form>
      ) : null}

      {/* TAB 5: VALIDATE, BUILD & EXPLICIT-APPROVAL DEPLOY */}
      {activeTab === 'deploy' ? (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Step 1: Validate */}
            <div className="rounded-xl border border-[#e4e7ec] bg-white p-6">
              <p className="font-mono text-xs text-[#525c68]">STEP 1</p>
              <h3 className="mt-1 text-base font-semibold text-[#14171a]">Validate Configuration</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#525c68]">
                Verifies industry Zod schemas, domain uniqueness, lead handling rules, and local image integrity.
              </p>
              <button
                type="button"
                disabled={runningValidate}
                onClick={handleValidate}
                className="mt-5 w-full rounded-lg border border-[#d0d5dd] bg-white px-4 py-2 text-sm font-semibold text-[#14171a] hover:bg-[#f9fafb] disabled:opacity-60"
              >
                {runningValidate ? 'Validating...' : 'Run Validation'}
              </button>
              {validationReport ? (
                <div className="mt-4 border-t border-[#e4e7ec] pt-3 text-xs">
                  <p className={validationReport.valid ? 'font-semibold text-emerald-800' : 'font-semibold text-red-700'}>
                    {validationReport.valid
                      ? `Valid (${validationReport.routes.length} routes)`
                      : 'Validation Issues Found'}
                  </p>
                  {validationReport.issues.map((i, idx) => (
                    <p key={idx} className="mt-1 text-red-700">
                      {i.path}: {i.message}
                    </p>
                  ))}
                  {validationReport.assetWarnings.map((w, idx) => (
                    <p key={idx} className="mt-1 text-amber-800">
                      {w}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Step 2: Build */}
            <div className="rounded-xl border border-[#e4e7ec] bg-white p-6">
              <p className="font-mono text-xs text-[#525c68]">STEP 2</p>
              <h3 className="mt-1 text-base font-semibold text-[#14171a]">Build Static Export</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#525c68]">
                Generates isolated static HTML, sitemap.xml, and robots.txt under{' '}
                <span className="font-mono">dist/clients/{client.clientId}</span>.
              </p>
              <button
                type="button"
                disabled={runningBuild}
                onClick={handleBuild}
                className="mt-5 w-full rounded-lg bg-[#1b4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-60"
              >
                {runningBuild ? 'Building Static Site...' : 'Build Static Export'}
              </button>
              {client.admin.lastBuildAt ? (
                <div className="mt-4 border-t border-[#e4e7ec] pt-3 text-xs text-[#525c68]">
                  <p>Last build: {new Date(client.admin.lastBuildAt).toLocaleString()}</p>
                  {generatedFiles.length > 0 ? (
                    <p className="mt-1 font-mono text-[11px]">
                      Files: {generatedFiles.join(', ')}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Step 3: Explicit Admin-Approved Deploy */}
            <div className="rounded-xl border border-[#e4e7ec] bg-white p-6">
              <p className="font-mono text-xs text-[#525c68]">STEP 3</p>
              <h3 className="mt-1 text-base font-semibold text-[#14171a]">
                Cloudflare Pages Deploy
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#525c68]">
                Deployment never runs automatically. Preview first, then explicitly confirm approval below.
              </p>
              <label className="mt-4 flex items-start gap-2 text-xs text-[#14171a]">
                <input
                  type="checkbox"
                  checked={deployApproved}
                  onChange={(e) => setDeployApproved(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#1b4332]"
                />
                <span>
                  I have previewed <span className="font-mono">{client.clientId}</span> and approve deploying to Cloudflare Pages project{' '}
                  <span className="font-mono">{client.admin.cloudflareProjectName ?? client.clientId}</span>.
                </span>
              </label>
              <button
                type="button"
                disabled={!deployApproved || runningDeploy}
                onClick={handleDeploy}
                className="mt-4 w-full rounded-lg border border-[#1b4332] bg-[#1b4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {runningDeploy ? 'Deploying...' : 'Deploy with Admin Approval'}
              </button>
              {client.admin.lastDeployUrl ? (
                <p className="mt-3 text-xs">
                  Live URL:{' '}
                  <a
                    href={client.admin.lastDeployUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[#1b4332] underline"
                  >
                    {client.admin.lastDeployUrl}
                  </a>
                </p>
              ) : null}
            </div>
          </div>

          {buildLog ? (
            <div className="rounded-xl border border-[#e4e7ec] bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#525c68]">
                Latest Build / Deployment Output
              </p>
              <pre className="mt-3 max-h-64 overflow-auto rounded-lg bg-[#14171a] p-4 font-mono text-xs text-slate-100">
                {buildLog}
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
