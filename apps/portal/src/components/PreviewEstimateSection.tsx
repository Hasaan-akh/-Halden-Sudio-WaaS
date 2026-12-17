'use client';

import { useState, type FormEvent } from 'react';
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

export interface PreviewEstimateSectionProps {
  businessName: string;
  contact: Omit<ContactInfo, 'leadRouting'>;
  conversion?: LandscapingConversionConfig;
  services?: ServiceItem[];
  inquiryConfig?: InquirySectionConfig;
}

type PreviewSubmitState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'email-preview'; message: string }
  | { status: 'whatsapp-ready'; url: string; message: string };

export function PreviewEstimateSection({
  businessName,
  contact,
  conversion,
  services = [],
  inquiryConfig,
}: PreviewEstimateSectionProps) {
  const leadHandling = contact.leadHandling;
  const configuredMode = leadHandling?.mode ?? 'email';
  const hasWhatsApp = Boolean(leadHandling?.whatsappNumber?.trim());
  const defaultChannel =
    configuredMode === 'whatsapp' || (configuredMode === 'both' && hasWhatsApp)
      ? 'whatsapp'
      : 'email';

  const [channel, setChannel] = useState<'whatsapp' | 'email'>(defaultChannel);
  const [state, setState] = useState<PreviewSubmitState>({ status: 'idle' });

  const activeChannel =
    configuredMode === 'both'
      ? channel
      : configuredMode === 'whatsapp'
        ? 'whatsapp'
        : 'email';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') ?? '').trim();
    const phone = String(formData.get('phone') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim();
    const projectType = String(formData.get('projectType') ?? '').trim();
    const propertySize = String(formData.get('propertySize') ?? '').trim();
    const address = String(formData.get('propertyAddress') ?? '').trim();
    const notes = String(formData.get('projectNotes') ?? '').trim();

    if (name.length < 2 || phone.length < 7) {
      setState({
        status: 'error',
        message: 'Please enter a valid name and phone number.',
      });
      return;
    }

    if (activeChannel === 'email' && !email.includes('@')) {
      setState({
        status: 'error',
        message: 'Email address is required when using the online form.',
      });
      return;
    }

    if (activeChannel === 'whatsapp') {
      const digits = (leadHandling?.whatsappNumber ?? '').replace(/\D/g, '');
      if (digits.length < 7) {
        setState({
          status: 'error',
          message: 'Configured WhatsApp number is invalid.',
        });
        return;
      }
      const lines = [
        leadHandling?.whatsappPrefillIntro?.trim() ||
          `Hello ${businessName}, I would like to submit an inquiry:`,
        '',
        `Name: ${name}`,
        `Phone: ${phone}`,
        ...(email ? [`Email: ${email}`] : []),
        `Topic: ${projectType}`,
        ...(propertySize ? [`Scope: ${propertySize}`] : []),
        ...(address ? [`Location / Address: ${address}`] : []),
        ...(notes ? [`Notes: ${notes}`] : []),
      ];
      const url = `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
      setState({
        status: 'whatsapp-ready',
        url,
        message:
          'Preview WhatsApp link prepared. Customers must click Open WhatsApp and press Send to deliver.',
      });
      return;
    }

    setState({
      status: 'email-preview',
      message:
        'Preview validated: in production this submits via POST /api/leads (no active SMTP provider is bundled; configure a webhook or email adapter for inbox delivery).',
    });
  }

  const formHeaderSlot =
    configuredMode === 'both' && hasWhatsApp ? (
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-4">
        <span className="text-xs font-medium text-brand-muted">Choose how to send</span>
        <div className="inline-flex rounded-control border border-brand-border bg-brand-surface p-0.5">
          <button
            type="button"
            onClick={() => {
              setChannel('whatsapp');
              setState({ status: 'idle' });
            }}
            className={
              channel === 'whatsapp'
                ? 'rounded-control bg-brand-primary px-3 py-1.5 text-xs font-semibold text-brand-on-primary'
                : 'rounded-control px-3 py-1.5 text-xs font-medium text-brand-text'
            }
          >
            WhatsApp (Fastest)
          </button>
          <button
            type="button"
            onClick={() => {
              setChannel('email');
              setState({ status: 'idle' });
            }}
            className={
              channel === 'email'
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
    state.status !== 'idle' ? (
      <div
        role={state.status === 'error' ? 'alert' : 'status'}
        className={
          state.status === 'error'
            ? 'rounded-control border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900'
            : 'rounded-control border border-brand-border bg-brand-surface px-4 py-3 text-sm text-brand-text'
        }
      >
        <p>{state.message}</p>
        {state.status === 'whatsapp-ready' ? (
          <div className="mt-3">
            <a
              href={state.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-control bg-brand-primary px-4 py-2 text-xs font-semibold text-brand-on-primary no-underline"
            >
              Open WhatsApp &amp; Press Send
            </a>
          </div>
        ) : null}
      </div>
    ) : undefined;

  if (conversion) {
    return (
      <LandscapingEstimateSection
        contact={contact}
        conversion={conversion}
        onSubmit={handleSubmit}
        formHeaderSlot={formHeaderSlot}
        formFooterSlot={formFooterSlot}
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
      onSubmit={handleSubmit}
      formHeaderSlot={formHeaderSlot}
      formFooterSlot={formFooterSlot}
      requireEmail={activeChannel !== 'whatsapp'}
      submitLabel={
        activeChannel === 'whatsapp'
          ? 'Prepare WhatsApp Message'
          : inquiryConfig?.submitLabel
      }
      submitHelperText={
        activeChannel === 'whatsapp'
          ? 'Opens a pre-filled WhatsApp summary; press Send inside WhatsApp to deliver.'
          : 'Submits via POST /api/leads when deployed with a webhook or email provider.'
      }
      hideForm={configuredMode === 'manual'}
    />
  );
}
