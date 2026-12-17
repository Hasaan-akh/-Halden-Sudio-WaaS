import { z } from 'zod';
import {
  emailSchema,
  formatZodIssues,
  phoneSchema,
} from '@halden-studio/config-schema';
import type {
  LeadHandlingMode,
  LeadRoutingConfig,
  ValidationResult,
} from '@halden-studio/shared-types';

export const DEFAULT_LEAD_ENDPOINT = '/api/leads';

const baseLeadFields = {
  siteId: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  phone: phoneSchema,
  projectType: z.string().trim().min(2, 'Please select a service or topic').max(120),
  propertySize: z.string().trim().min(1).max(120).optional().default('General'),
  timeline: z.string().trim().max(120).optional(),
  budgetRange: z.string().trim().max(120).optional(),
  preferredContactMethod: z.enum(['phone', 'email', 'text']).optional(),
  propertyAddress: z.string().trim().max(240).optional(),
  projectNotes: z.string().trim().max(2000).optional(),
  turnstileToken: z.string().trim().max(2048).optional(),
  honeypot: z.string().max(240).optional(),
};

export const leadSubmissionSchema = z.object({
  ...baseLeadFields,
  email: emailSchema,
});

export const whatsappLeadSubmissionSchema = z.object({
  ...baseLeadFields,
  email: z.union([z.literal(''), emailSchema]).optional().transform((val) => (val ? val : undefined)),
});

export type LeadSubmission = z.output<typeof leadSubmissionSchema>;
export type LeadSubmissionInput = z.input<typeof leadSubmissionSchema>;
export type WhatsAppLeadSubmission = z.output<typeof whatsappLeadSubmissionSchema>;

export interface LeadDispatchPayload {
  subject: string;
  recipientEmail: string;
  ccEmails: string[];
  replyTo: string;
  webhookUrl?: string;
  lead: Omit<LeadSubmission, 'turnstileToken' | 'honeypot'>;
  submittedAt: string;
}

export type LeadEmailDeliveryStatus = 'unconfigured' | 'sent';

export interface LeadEmailAdapterResult {
  status: LeadEmailDeliveryStatus;
  provider?: string;
}

export interface LeadEmailAdapter {
  sendLeadEmail(
    payload: LeadDispatchPayload,
    env: Record<string, string | undefined>
  ): Promise<LeadEmailAdapterResult>;
}

/**
 * Provider-independent email adapter placeholder while the transactional email
 * provider decision (PD-04) remains open.
 */
export const unconfiguredLeadEmailAdapter: LeadEmailAdapter = {
  async sendLeadEmail() {
    return { status: 'unconfigured' };
  },
};

export function parseLeadSubmission(input: unknown): ValidationResult<LeadSubmission> {
  const result = leadSubmissionSchema.safeParse(input);
  if (result.success) {
    return {
      success: true,
      data: result.data,
      issues: [],
    };
  }

  return {
    success: false,
    data: null,
    issues: formatZodIssues(result.error),
  };
}

export function parseLeadSubmissionForMode(
  input: unknown,
  mode: LeadHandlingMode = 'email'
): ValidationResult<WhatsAppLeadSubmission> {
  if (mode === 'whatsapp') {
    const result = whatsappLeadSubmissionSchema.safeParse(input);
    if (result.success) {
      return {
        success: true,
        data: result.data,
        issues: [],
      };
    }
    return {
      success: false,
      data: null,
      issues: formatZodIssues(result.error),
    };
  }

  return parseLeadSubmission(input);
}

export function normalizeWhatsAppDigits(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    throw new Error('Configured WhatsApp phone number is invalid.');
  }
  return digits;
}

export function buildWhatsAppLeadMessage(options: {
  businessName: string;
  prefillIntro?: string;
  lead: Omit<WhatsAppLeadSubmission, 'turnstileToken' | 'honeypot'>;
}): string {
  const { businessName, prefillIntro, lead } = options;
  const intro =
    prefillIntro?.trim() ||
    `Hello ${businessName}, I would like to request a landscaping estimate:`;

  const lines: string[] = [
    intro,
    '',
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
  ];

  if (lead.email) {
    lines.push(`Email: ${lead.email}`);
  }
  lines.push(`Service: ${lead.projectType}`);
  lines.push(`Property Size: ${lead.propertySize}`);
  if (lead.propertyAddress) {
    lines.push(`Location / Address: ${lead.propertyAddress}`);
  }
  if (lead.timeline) {
    lines.push(`Target Timeline: ${lead.timeline}`);
  }
  if (lead.budgetRange) {
    lines.push(`Estimated Budget: ${lead.budgetRange}`);
  }
  if (lead.projectNotes) {
    lines.push(`Project Notes: ${lead.projectNotes}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppLeadUrl(options: {
  whatsappNumber?: string;
  businessName: string;
  prefillIntro?: string;
  lead: Omit<WhatsAppLeadSubmission, 'turnstileToken' | 'honeypot'>;
}): string {
  if (!options.whatsappNumber) {
    throw new Error('WhatsApp lead number is not configured for this client.');
  }
  const digits = normalizeWhatsAppDigits(options.whatsappNumber);
  const message = buildWhatsAppLeadMessage({
    businessName: options.businessName,
    prefillIntro: options.prefillIntro,
    lead: options.lead,
  });
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildLeadDispatchPayload(
  submission: LeadSubmission,
  routing: LeadRoutingConfig,
  submittedAt = new Date().toISOString()
): LeadDispatchPayload {
  const { turnstileToken: _token, honeypot: _honeypot, ...lead } = submission;
  const prefix = routing.subjectPrefix?.trim() || '[Website Lead]';

  return {
    subject: `${prefix} ${submission.projectType} — ${submission.name}`,
    recipientEmail: routing.recipientEmail,
    ccEmails: routing.ccEmails ?? [],
    replyTo: submission.email,
    webhookUrl: routing.webhookUrl,
    lead,
    submittedAt,
  };
}
