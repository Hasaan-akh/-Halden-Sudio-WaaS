'use client';

import { useState, type FormEvent } from 'react';
import {
  LandscapingEstimateSection,
  type LandscapingConversionConfig,
} from '@halden-studio/industries';
import type { ContactInfo } from '@halden-studio/shared-types';
import { DEFAULT_LEAD_ENDPOINT, parseLeadSubmission } from '../../lib/lead-capture';

export interface LeadEstimateSectionClientProps {
  siteId: string;
  contact: ContactInfo;
  conversion: LandscapingConversionConfig;
  endpoint?: string;
}

type SubmissionState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; message: string }
  | { status: 'success'; message: string };

export function LeadEstimateSectionClient({
  siteId,
  contact,
  conversion,
  endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT ?? DEFAULT_LEAD_ENDPOINT,
}: LeadEstimateSectionClientProps) {
  const [state, setState] = useState<SubmissionState>({ status: 'idle' });
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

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
      turnstileToken:
        String(formData.get('cf-turnstile-response') ?? '') || undefined,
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
        setState({
          status: 'error',
          message: `We could not submit online right now (HTTP ${response.status}). Please call ${contact.phone} or email ${contact.email}.`,
        });
        return;
      }

      form.reset();
      setState({
        status: 'success',
        message: `Thank you! Your estimate request was received. ${conversion.responseTimePromise}.`,
      });
    } catch {
      setState({
        status: 'error',
        message: `Online submission is unavailable in this preview. Please contact us directly at ${contact.phone} or ${contact.email}.`,
      });
    }
  }

  return (
    <div>
      <LandscapingEstimateSection
        contact={contact}
        conversion={conversion}
        formAction={endpoint}
        formMethod="post"
        onSubmit={handleSubmit}
      />

      {turnstileSiteKey ? (
        <div
          className="cf-turnstile mx-auto max-w-7xl px-[var(--hs-container-px)] pb-4"
          data-sitekey={turnstileSiteKey}
        />
      ) : null}

      {state.status !== 'idle' ? (
        <div className="mx-auto max-w-7xl px-[var(--hs-container-px)] pb-8">
          <div
            role={state.status === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={
              state.status === 'error'
                ? 'rounded-control border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900'
                : 'rounded-control border border-brand-border bg-brand-background px-4 py-3 text-sm text-brand-text shadow-token-sm'
            }
          >
            {state.status === 'submitting'
              ? 'Sending your estimate request...'
              : state.message}
          </div>
        </div>
      ) : null}
    </div>
  );
}
