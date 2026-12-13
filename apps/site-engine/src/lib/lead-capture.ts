import { z } from 'zod';
import {
  emailSchema,
  formatZodIssues,
  phoneSchema,
} from '@halden-studio/config-schema';
import type { LeadRoutingConfig, ValidationResult } from '@halden-studio/shared-types';

export const DEFAULT_LEAD_ENDPOINT = '/api/leads';

export const leadSubmissionSchema = z.object({
  siteId: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  phone: phoneSchema,
  email: emailSchema,
  projectType: z.string().trim().min(2, 'Please select a service').max(120),
  propertySize: z.string().trim().min(2, 'Please select a property size').max(120),
  timeline: z.string().trim().max(120).optional(),
  budgetRange: z.string().trim().max(120).optional(),
  preferredContactMethod: z.enum(['phone', 'email', 'text']).optional(),
  propertyAddress: z.string().trim().max(240).optional(),
  projectNotes: z.string().trim().max(2000).optional(),
  turnstileToken: z.string().trim().max(2048).optional(),
});

export type LeadSubmission = z.output<typeof leadSubmissionSchema>;
export type LeadSubmissionInput = z.input<typeof leadSubmissionSchema>;

export interface LeadDispatchPayload {
  subject: string;
  recipientEmail: string;
  ccEmails: string[];
  replyTo: string;
  webhookUrl?: string;
  lead: Omit<LeadSubmission, 'turnstileToken'>;
  submittedAt: string;
}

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

export function buildLeadDispatchPayload(
  submission: LeadSubmission,
  routing: LeadRoutingConfig,
  submittedAt = new Date().toISOString()
): LeadDispatchPayload {
  const { turnstileToken: _token, ...lead } = submission;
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
