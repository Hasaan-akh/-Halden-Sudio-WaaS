/**
 * Lowercase URL-safe identifier (e.g., "acme-services", "austin-metro").
 */
export type Slug = string;

/**
 * Hexadecimal color string in #RGB or #RRGGBB format.
 */
export type HexColor = string;

/**
 * Canonical days of the week for business operating hours.
 */
export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

/**
 * Reusable image asset descriptor shared across logos, services, and galleries.
 */
export interface ImageAsset {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  caption?: string;
}

/**
 * Reusable link / call-to-action descriptor.
 */
export interface ActionLink {
  label: string;
  href: string;
  external?: boolean;
}

/**
 * Navigation menu item supporting optional nested links.
 */
export interface NavigationItem {
  label: string;
  href: string;
  external?: boolean;
  children?: NavigationItem[];
}

/**
 * Single day operating hours entry.
 */
export interface BusinessHoursEntry {
  day: DayOfWeek;
  open?: string;
  close?: string;
  closed: boolean;
}

/**
 * Structured field-level validation issue returned by config validators.
 */
export interface ValidationIssue {
  path: string;
  message: string;
  code: string;
}

/**
 * Discriminated result type for safe configuration validation.
 */
export type ValidationResult<T> =
  | {
      success: true;
      data: T;
      issues: [];
    }
  | {
      success: false;
      data: null;
      issues: ValidationIssue[];
    };
