import { z } from 'zod';
import type { NavigationItem } from '@halden-studio/shared-types';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const DOMAIN_REGEX =
  /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
const TIME_24H_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export const slugSchema = z
  .string()
  .trim()
  .min(2, 'Slug must be at least 2 characters')
  .max(64, 'Slug must be at most 64 characters')
  .regex(SLUG_REGEX, 'Slug must be lowercase alphanumeric with single hyphens');

export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, 'Color must be a valid hex value (#RGB or #RRGGBB)');

export const httpUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid URL')
  .refine(
    (value) => value.startsWith('https://') || value.startsWith('http://'),
    'URL must use http:// or https://'
  );

export const relativeOrHttpUrlSchema = z
  .string()
  .trim()
  .min(1, 'Path or URL cannot be empty')
  .refine(
    (value) =>
      value.startsWith('/') ||
      value.startsWith('#') ||
      value.startsWith('https://') ||
      value.startsWith('http://'),
    'Must be a root-relative path (/...), anchor (#...), or http(s):// URL'
  );

export const domainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(DOMAIN_REGEX, 'Must be a valid domain name (e.g. example.com)');

export const emailSchema = z.string().trim().email('Must be a valid email address');

export const phoneSchema = z
  .string()
  .trim()
  .min(7, 'Phone number is too short')
  .max(30, 'Phone number is too long')
  .refine(
    (value) => (value.match(/\d/g) ?? []).length >= 7,
    'Phone number must contain at least 7 digits'
  );

export const dayOfWeekSchema = z.enum([
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]);

export const imageAssetSchema = z.object({
  src: relativeOrHttpUrlSchema,
  alt: z.string().trim().min(1, 'Image alt text is required').max(200),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  caption: z.string().trim().max(240).optional(),
});

export const actionLinkSchema = z.object({
  label: z.string().trim().min(1, 'Link label is required').max(60),
  href: relativeOrHttpUrlSchema,
  external: z.boolean().optional(),
});

export const navigationItemSchema: z.ZodType<NavigationItem> = z.lazy(() =>
  z.object({
    label: z.string().trim().min(1, 'Navigation label is required').max(50),
    href: relativeOrHttpUrlSchema,
    external: z.boolean().optional(),
    children: z.array(navigationItemSchema).optional(),
  })
);

export const businessHoursEntrySchema = z
  .object({
    day: dayOfWeekSchema,
    open: z
      .string()
      .trim()
      .regex(TIME_24H_REGEX, 'Open time must use 24-hour HH:MM format')
      .optional(),
    close: z
      .string()
      .trim()
      .regex(TIME_24H_REGEX, 'Close time must use 24-hour HH:MM format')
      .optional(),
    closed: z.boolean().default(false),
  })
  .superRefine((entry, ctx) => {
    if (!entry.closed && (!entry.open || !entry.close)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Open and close times are required when day is not closed',
        path: ['open'],
      });
    }
  });
