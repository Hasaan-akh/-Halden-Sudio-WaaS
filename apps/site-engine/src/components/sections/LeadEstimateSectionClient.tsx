'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  LandscapingEstimateSection,
  type LandscapingConversionConfig,
} from '@halden-studio/industries';
import type { ContactInfo } from '@halden-studio/shared-types';
import { DEFAULT_LEAD_ENDPOINT, parseLeadSubmission } from '../../lib/lead-capture';

export interface LeadEstimateSectionClientProps {
  siteId: string;
  contact: Omit<ContactInfo, 'leadRouting'>;
  conversion: LandscapingConversionConfig;
  endpoint?: string;
}

type SubmissionState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; message: string }
  | { status: 'success'; message: string };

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
  contact,
  conversion,
  endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT ?? DEFAULT_LEAD_ENDPOINT,
}: LeadEstimateSectionClientProps) {
  const [state, setState] = useState<SubmissionState>({ status: 'idle' });
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!turnstileSiteKey || typeof document === 'undefined') {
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
  }, [turnstileSiteKey]);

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
      propertySize: String(formData.get('propertySize') ?? ''),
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

    const validation = parseLeadSubmission(rawPayload);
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
      conversion.estimateFormConfig.requireAddress &&
      !validation.data.propertyAddress
    ) {
      setState({
        status: 'error',
        message: 'Please enter your property address or ZIP code.',
      });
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
          // Non-JSON upstream error (e.g. local Next.js dev server without Pages Functions)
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
        message: `Thank you! Your estimate request was received. ${conversion.responseTimePromise}.`,
      });
    } catch {
      setState({
        status: 'error',
        message: `Online submission is unavailable right now. Please contact us directly at ${contact.phone} or ${contact.email}.`,
      });
    }
  }

  const formFooterSlot =
    turnstileSiteKey || state.status !== 'idle' ? (
      <div className="space-y-4">
        {turnstileSiteKey ? (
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
            {state.status === 'submitting'
              ? 'Sending your estimate request...'
              : state.message}
          </div>
        ) : null}
      </div>
    ) : undefined;

  return (
    <LandscapingEstimateSection
      contact={contact}
      conversion={conversion}
      formAction={endpoint}
      formMethod="post"
      onSubmit={handleSubmit}
      formFooterSlot={formFooterSlot}
      isSubmitting={state.status === 'submitting'}
    />
  );
}
