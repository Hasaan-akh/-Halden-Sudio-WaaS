'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  BusinessInquirySection,
  LandscapingEstimateSection,
  type LandscapingConversionConfig,
} from '@halden-studio/industries';
import type {
  ContactInfo,
  InquirySectionConfig,
  ServiceItem,
} from '@halden-studio/shared-types';
import {
  DEFAULT_LEAD_ENDPOINT,
  buildWhatsAppLeadUrl,
  parseLeadSubmissionForMode,
} from '../../lib/lead-capture';

export interface LeadEstimateSectionClientProps {
  siteId: string;
  businessName?: string;
  contact: Omit<ContactInfo, 'leadRouting'>;
  conversion?: LandscapingConversionConfig;
  services?: ServiceItem[];
  inquiryConfig?: InquirySectionConfig;
  endpoint?: string;
}

type SubmissionState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; message: string }
  | { status: 'success'; message: string }
  | { status: 'whatsapp-ready'; url: string; message: string };

const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js';

declare global {
  interface Window {
    turnstile?: {
      reset?: () => void;
    };
  }
}

export function LeadEstimateSectionClient({
  siteId,
  businessName = 'our team',
  contact,
  conversion,
  services = [],
  inquiryConfig,
  endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT ?? DEFAULT_LEAD_ENDPOINT,
}: LeadEstimateSectionClientProps) {
  const leadHandling = contact.leadHandling;
  const configuredMode = leadHandling?.mode ?? 'email';
  const hasWhatsAppNumber = Boolean(leadHandling?.whatsappNumber?.trim());
  const defaultChannel =
    configuredMode === 'whatsapp' || (configuredMode === 'both' && hasWhatsAppNumber)
      ? 'whatsapp'
      : 'email';

  const [selectedChannel, setSelectedChannel] = useState<'whatsapp' | 'email'>(defaultChannel);
  const [state, setState] = useState<SubmissionState>({ status: 'idle' });
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  const activeChannel =
    configuredMode === 'both'
      ? selectedChannel
      : configuredMode === 'whatsapp'
        ? 'whatsapp'
        : 'email';

  useEffect(() => {
    if (activeChannel !== 'email' || !turnstileSiteKey || typeof document === 'undefined') {
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`
    );
    if (existing) {
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }, [activeChannel, turnstileSiteKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const turnstileToken =
      String(formData.get('cf-turnstile-response') ?? '') ||
      form.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]')
        ?.value ||
      undefined;

    const rawPayload = {
      siteId,
      name: String(formData.get('name') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      email: String(formData.get('email') ?? ''),
      projectType: String(formData.get('projectType') ?? ''),
      propertySize: String(formData.get('propertySize') ?? '') || 'General',
      timeline: String(formData.get('timeline') ?? '') || undefined,
      budgetRange: String(formData.get('budgetRange') ?? '') || undefined,
      preferredContactMethod:
        (String(formData.get('preferredContactMethod') ?? '') || undefined) as
          | 'phone'
          | 'email'
          | 'text'
          | undefined,
      propertyAddress: String(formData.get('propertyAddress') ?? '') || undefined,
      projectNotes: String(formData.get('projectNotes') ?? '') || undefined,
      turnstileToken,
      honeypot: String(formData.get('companyWebsite') ?? '') || undefined,
    };

    const validation = parseLeadSubmissionForMode(rawPayload, activeChannel);
    if (!validation.success) {
      const firstIssue = validation.issues[0];
      setState({
        status: 'error',
        message: firstIssue
          ? `${firstIssue.path}: ${firstIssue.message}`
          : 'Please review the highlighted form fields.',
      });
      return;
    }

    if (
      conversion?.estimateFormConfig.requireAddress &&
      !validation.data.propertyAddress
    ) {
      setState({
        status: 'error',
        message: 'Please enter your property address or ZIP code.',
      });
      return;
    }

    if (activeChannel === 'whatsapp') {
      try {
        const waUrl = buildWhatsAppLeadUrl({
          whatsappNumber: leadHandling?.whatsappNumber,
          businessName,
          prefillIntro: leadHandling?.whatsappPrefillIntro,
          lead: validation.data,
        });
        setState({
          status: 'whatsapp-ready',
          url: waUrl,
          message:
            'Your message is prepared. Click Open WhatsApp below and press Send inside WhatsApp to deliver your request.',
        });
      } catch (err) {
        setState({
          status: 'error',
          message:
            err instanceof Error
              ? err.message
              : `WhatsApp is not configured. Please call ${contact.phone}.`,
        });
      }
      return;
    }

    setState({ status: 'submitting' });

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.data),
      });

      if (!response.ok) {
        let serverError: string | undefined;
        try {
          const errorJson = (await response.json()) as { error?: unknown };
          if (typeof errorJson.error === 'string' && errorJson.error.trim()) {
            serverError = errorJson.error.trim();
          }
        } catch {
          // Non-JSON upstream error
        }

        setState({
          status: 'error',
          message: serverError
            ? `${serverError} Please call ${contact.phone} or email ${contact.email}.`
            : `We could not submit online right now (HTTP ${response.status}). Please call ${contact.phone} or email ${contact.email}.`,
        });
        return;
      }

      form.reset();
      if (typeof window !== 'undefined') {
        window.turnstile?.reset?.();
      }
      setState({
        status: 'success',
        message: conversion
          ? `Thank you! Your estimate request was received. ${conversion.responseTimePromise}.`
          : 'Thank you! Your inquiry was received by the submission endpoint.',
      });
    } catch {
      setState({
        status: 'error',
        message: `Online submission is unavailable right now. Please contact us directly at ${contact.phone} or ${contact.email}.`,
      });
    }
  }

  const formHeaderSlot =
    configuredMode === 'both' && hasWhatsAppNumber ? (
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-4">
        <span className="text-xs font-medium text-brand-muted">Choose how to send</span>
        <div className="inline-flex rounded-control border border-brand-border bg-brand-surface p-0.5">
          <button
            type="button"
            onClick={() => {
              setSelectedChannel('whatsapp');
              setState({ status: 'idle' });
            }}
            className={
              selectedChannel === 'whatsapp'
                ? 'rounded-control bg-brand-primary px-3 py-1.5 text-xs font-semibold text-brand-on-primary'
                : 'rounded-control px-3 py-1.5 text-xs font-medium text-brand-text'
            }
          >
            WhatsApp (Fastest)
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedChannel('email');
              setState({ status: 'idle' });
            }}
            className={
              selectedChannel === 'email'
                ? 'rounded-control bg-brand-primary px-3 py-1.5 text-xs font-semibold text-brand-on-primary'
                : 'rounded-control px-3 py-1.5 text-xs font-medium text-brand-text'
            }
          >
            Online Form
          </button>
        </div>
      </div>
    ) : undefined;

  const formFooterSlot =
    (activeChannel === 'email' && turnstileSiteKey) || state.status !== 'idle' ? (
      <div className="space-y-4">
        {activeChannel === 'email' && turnstileSiteKey ? (
          <div className="cf-turnstile" data-sitekey={turnstileSiteKey} />
        ) : null}

        {state.status !== 'idle' ? (
          <div
            role={state.status === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={
              state.status === 'error'
                ? 'rounded-control border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900'
                : 'rounded-control border border-brand-border bg-brand-surface px-4 py-3 text-sm text-brand-text shadow-token-sm'
            }
          >
            <p>
              {state.status === 'submitting'
                ? 'Sending your inquiry...'
                : state.message}
            </p>
            {state.status === 'whatsapp-ready' ? (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a
                  href={state.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-control bg-brand-primary px-4 py-2 text-xs font-semibold text-brand-on-primary no-underline hover:opacity-90"
                >
                  Open WhatsApp &amp; Press Send
                </a>
                <span className="text-xs text-brand-muted">
                  Messages are sent directly by you inside WhatsApp.
                </span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    ) : undefined;

  if (conversion) {
    return (
      <LandscapingEstimateSection
        contact={contact}
        conversion={conversion}
        formAction={activeChannel === 'email' ? endpoint : undefined}
        formMethod={activeChannel === 'email' ? 'post' : undefined}
        onSubmit={handleSubmit}
        formHeaderSlot={formHeaderSlot}
        formFooterSlot={formFooterSlot}
        isSubmitting={state.status === 'submitting'}
        requireEmail={activeChannel !== 'whatsapp'}
        submitLabel={
          activeChannel === 'whatsapp'
            ? 'Prepare WhatsApp Message'
            : conversion.estimateCtaLabel
        }
        submitHelperText={
          activeChannel === 'whatsapp'
            ? 'Opens a pre-filled WhatsApp summary; press Send inside WhatsApp to deliver.'
            : 'Your estimate request goes directly to our local team.'
        }
        hideForm={configuredMode === 'manual'}
      />
    );
  }

  return (
    <BusinessInquirySection
      contact={contact}
      services={services}
      inquiryConfig={inquiryConfig}
      formAction={activeChannel === 'email' ? endpoint : undefined}
      formMethod={activeChannel === 'email' ? 'post' : undefined}
      onSubmit={handleSubmit}
      formHeaderSlot={formHeaderSlot}
      formFooterSlot={formFooterSlot}
      isSubmitting={state.status === 'submitting'}
      requireEmail={activeChannel !== 'whatsapp'}
      submitLabel={
        activeChannel === 'whatsapp'
          ? 'Prepare WhatsApp Message'
          : inquiryConfig?.submitLabel
      }
      submitHelperText={
        activeChannel === 'whatsapp'
          ? 'Opens a pre-filled WhatsApp summary; press Send inside WhatsApp to deliver.'
          : 'Submits to the configured /api/leads endpoint.'
      }
      hideForm={configuredMode === 'manual'}
    />
  );
}
