import type { FormEventHandler, ReactNode } from 'react';
import {
  Button,
  Container,
  Heading,
  Link,
  Section,
} from '@halden-studio/core';
import type { ContactInfo } from '@halden-studio/shared-types';
import type { LandscapingConversionConfig } from '../schema.js';

export interface LandscapingEstimateSectionProps {
  id?: string;
  contact: Omit<ContactInfo, 'leadRouting'>;
  conversion: LandscapingConversionConfig;
  formAction?: string;
  formMethod?: 'post' | 'get';
  onSubmit?: FormEventHandler<HTMLFormElement>;
  formHeaderSlot?: ReactNode;
  formFooterSlot?: ReactNode;
  isSubmitting?: boolean;
  requireEmail?: boolean;
  submitLabel?: string;
  submitHelperText?: string;
  hideForm?: boolean;
  className?: string;
}

const CONTACT_METHOD_LABELS: Record<
  LandscapingConversionConfig['preferredContactMethods'][number],
  string
> = {
  phone: 'Phone Call',
  email: 'Email',
  text: 'Text Message (SMS)',
};

export function LandscapingEstimateSection({
  id = 'estimate',
  contact,
  conversion,
  formAction,
  formMethod = 'post',
  onSubmit,
  formHeaderSlot,
  formFooterSlot,
  isSubmitting = false,
  requireEmail,
  submitLabel,
  submitHelperText,
  hideForm = false,
  className,
}: LandscapingEstimateSectionProps) {
  const { estimateFormConfig } = conversion;
  const leadMode = contact.leadHandling?.mode ?? 'email';
  const emailIsRequired =
    requireEmail !== undefined ? requireEmail : leadMode !== 'whatsapp' && leadMode !== 'manual';
  const whatsappDigits = contact.leadHandling?.whatsappNumber?.replace(/\D/g, '');
  const showWhatsAppInfo =
    Boolean(whatsappDigits) && (leadMode === 'whatsapp' || leadMode === 'both');

  return (
    <Section id={id} spacing="lg" surface="surface" className={className}>
      <Container size="wide">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Contact & Conversion Information */}
          <div className="lg:col-span-5">
            <Heading as="h2" size="xl">
              {conversion.estimateSectionHeading}
            </Heading>
            <p className="mt-3 text-base leading-[var(--hs-leading-normal)] text-brand-muted">
              {conversion.estimateSectionSubheading}
            </p>

            <div className="mt-6 space-y-4 rounded-surface border border-brand-border bg-brand-background p-6 shadow-token-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Call Directly
                </p>
                <Link
                  href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                  variant="default"
                  className="mt-1 inline-block text-lg font-semibold"
                >
                  {contact.phone}
                </Link>
              </div>

              {showWhatsAppInfo && whatsappDigits ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                    WhatsApp Estimates
                  </p>
                  <Link
                    href={`https://wa.me/${whatsappDigits}`}
                    external
                    variant="default"
                    className="mt-1 inline-block text-sm font-semibold"
                  >
                    {contact.leadHandling?.whatsappNumber}
                  </Link>
                </div>
              ) : null}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Email
                </p>
                <Link
                  href={`mailto:${contact.email}`}
                  variant="muted"
                  className="mt-1 inline-block text-sm"
                >
                  {contact.email}
                </Link>
              </div>

              {contact.address ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                    Service Office
                  </p>
                  <p className="mt-1 text-sm text-brand-text">
                    {[
                      contact.address.street,
                      `${contact.address.city}, ${contact.address.state}${contact.address.postalCode ? ` ${contact.address.postalCode}` : ''}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              ) : null}

              {contact.hours.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                    Business Hours
                  </p>
                  <ul className="mt-1.5 space-y-1 text-sm text-brand-text">
                    {contact.hours.map((entry) => (
                      <li key={entry.day} className="flex justify-between gap-4 capitalize">
                        <span>{entry.day}</span>
                        <span className="text-brand-muted">
                          {entry.closed ? 'Closed' : `${entry.open} – ${entry.close}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="border-t border-brand-border pt-4 text-xs text-brand-muted space-y-1">
                <p className="font-medium text-brand-text">{conversion.responseTimePromise}</p>
                <p>{conversion.freeEstimateNote}</p>
                {conversion.financingAvailable ? (
                  <p className="font-medium text-brand-accent">
                    Flexible project financing options available.
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Configurable Estimate Request Form or Manual Contact Guidance */}
          <div className="lg:col-span-7">
            {hideForm ? (
              <div className="rounded-surface border border-brand-border bg-brand-background p-6 shadow-token-sm sm:p-8">
                <Heading as="h3" size="lg">
                  Direct Estimate Scheduling
                </Heading>
                <p className="mt-3 text-sm leading-[var(--hs-leading-normal)] text-brand-muted">
                  {contact.leadHandling?.manualInstructions ??
                    `Call ${contact.phone} or email ${contact.email} to request an on-site estimate directly with our team.`}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                    variant="button"
                    buttonVariant="primary"
                    buttonSize="md"
                  >
                    Call {contact.phone}
                  </Link>
                  <Link
                    href={`mailto:${contact.email}`}
                    variant="button"
                    buttonVariant="outline"
                    buttonSize="md"
                  >
                    Email {contact.email}
                  </Link>
                </div>
              </div>
            ) : (
              <form
                action={formAction}
                method={formAction ? formMethod : undefined}
                onSubmit={onSubmit}
                className="rounded-surface border border-brand-border bg-brand-background p-6 shadow-token-sm sm:p-8"
              >
                {formHeaderSlot ? <div className="mb-5">{formHeaderSlot}</div> : null}

                <div className="hidden" aria-hidden="true">
                  <label htmlFor="hs-estimate-company-website">Company Website</label>
                  <input
                    id="hs-estimate-company-website"
                    name="companyWebsite"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="hs-estimate-name"
                      className="block text-sm font-medium text-brand-text"
                    >
                      Full Name
                    </label>
                    <input
                      id="hs-estimate-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="hs-estimate-phone"
                      className="block text-sm font-medium text-brand-text"
                    >
                      Phone Number
                    </label>
                    <input
                      id="hs-estimate-phone"
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="hs-estimate-email"
                      className="block text-sm font-medium text-brand-text"
                    >
                      Email Address{' '}
                      {!emailIsRequired ? (
                        <span className="text-xs font-normal text-brand-muted">(Optional)</span>
                      ) : null}
                    </label>
                    <input
                      id="hs-estimate-email"
                      name="email"
                      type="email"
                      required={emailIsRequired}
                      autoComplete="email"
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="hs-estimate-project-type"
                      className="block text-sm font-medium text-brand-text"
                    >
                      Service Needed
                    </label>
                    <select
                      id="hs-estimate-project-type"
                      name="projectType"
                      required
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    >
                      {estimateFormConfig.projectTypeOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="hs-estimate-property-size"
                      className="block text-sm font-medium text-brand-text"
                    >
                      Estimated Property Size
                    </label>
                    <select
                      id="hs-estimate-property-size"
                      name="propertySize"
                      required
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    >
                      {estimateFormConfig.propertySizeOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  {estimateFormConfig.timelineOptions.length > 0 ? (
                    <div>
                      <label
                        htmlFor="hs-estimate-timeline"
                        className="block text-sm font-medium text-brand-text"
                      >
                        Target Timeline
                      </label>
                      <select
                        id="hs-estimate-timeline"
                        name="timeline"
                        className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                      >
                        {estimateFormConfig.timelineOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}

                  {estimateFormConfig.budgetRangeOptions.length > 0 ? (
                    <div>
                      <label
                        htmlFor="hs-estimate-budget"
                        className="block text-sm font-medium text-brand-text"
                      >
                        Estimated Budget
                      </label>
                      <select
                        id="hs-estimate-budget"
                        name="budgetRange"
                        className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                      >
                        {estimateFormConfig.budgetRangeOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}

                  {estimateFormConfig.showPreferredContactMethod ? (
                    <div>
                      <label
                        htmlFor="hs-estimate-contact-method"
                        className="block text-sm font-medium text-brand-text"
                      >
                        Preferred Contact Method
                      </label>
                      <select
                        id="hs-estimate-contact-method"
                        name="preferredContactMethod"
                        className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                      >
                        {conversion.preferredContactMethods.map((method) => (
                          <option key={method} value={method}>
                            {CONTACT_METHOD_LABELS[method]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="hs-estimate-address"
                      className="block text-sm font-medium text-brand-text"
                    >
                      Property Address / ZIP Code
                    </label>
                    <input
                      id="hs-estimate-address"
                      name="propertyAddress"
                      type="text"
                      required={estimateFormConfig.requireAddress}
                      autoComplete="street-address"
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="hs-estimate-details"
                      className="block text-sm font-medium text-brand-text"
                    >
                      Project Notes
                    </label>
                    <textarea
                      id="hs-estimate-details"
                      name="projectNotes"
                      rows={4}
                      className="mt-1.5 w-full rounded-control border border-brand-border bg-brand-surface px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-accent focus:outline-none"
                    />
                  </div>
                </div>

                {formFooterSlot ? <div className="mt-5">{formFooterSlot}</div> : null}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting || undefined}
                  >
                    {isSubmitting
                      ? 'Preparing...'
                      : (submitLabel ?? conversion.estimateCtaLabel)}
                  </Button>
                  <p className="text-xs text-brand-muted">
                    {submitHelperText ??
                      'Your estimate request goes directly to our local team.'}
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
}
