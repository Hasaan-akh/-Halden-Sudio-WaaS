import type { CSSProperties } from 'react';
import type { BrandingThemeConfig, HexColor } from '@halden-studio/shared-types';
import { DEFAULT_THEME_CONFIG } from './defaults.js';

export type ThemeCssVariables = Record<`--hs-${string}`, string>;

function normalizeHex(hex: string): string | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return cleaned
      .split('')
      .map((char) => `${char}${char}`)
      .join('');
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

function getRelativeLuminance(hex: string): number {
  const normalized = normalizeHex(hex);
  if (!normalized) return 0.5;

  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Selects high-contrast foreground text (#ffffff or #0f172a) for a given background hex.
 */
export function getContrastForeground(backgroundHex: HexColor): HexColor {
  const luminance = getRelativeLuminance(backgroundHex);
  return luminance > 0.42 ? '#0f172a' : '#ffffff';
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const normA = normalizeHex(hexA);
  const normB = normalizeHex(hexB);
  if (!normA || !normB) return '#e2e8f0';

  const mixChannel = (start: number) => {
    const a = parseInt(normA.slice(start, start + 2), 16);
    const b = parseInt(normB.slice(start, start + 2), 16);
    const value = Math.round(a * (1 - weightB) + b * weightB);
    return value.toString(16).padStart(2, '0');
  };

  return `#${mixChannel(0)}${mixChannel(2)}${mixChannel(4)}`;
}

const RADIUS_MAP: Record<NonNullable<BrandingThemeConfig['borderRadius']>, string> = {
  none: 'var(--hs-radius-none)',
  sm: 'var(--hs-radius-sm)',
  md: 'var(--hs-radius-md)',
  lg: 'var(--hs-radius-lg)',
  full: 'var(--hs-radius-full)',
};

const SURFACE_RADIUS_MAP: Record<
  NonNullable<BrandingThemeConfig['borderRadius']>,
  string
> = {
  none: 'var(--hs-radius-none)',
  sm: 'var(--hs-radius-sm)',
  md: 'var(--hs-radius-lg)',
  lg: 'var(--hs-radius-lg)',
  full: '1.25rem',
};

const SCALE_MAP: Record<
  NonNullable<NonNullable<BrandingThemeConfig['typography']>['scale']>,
  string
> = {
  compact: '0.94',
  standard: '1',
  relaxed: '1.06',
};

export interface ThemeInput {
  colors?: Partial<BrandingThemeConfig['colors']>;
  typography?: BrandingThemeConfig['typography'];
  borderRadius?: BrandingThemeConfig['borderRadius'];
  colorMode?: BrandingThemeConfig['colorMode'];
}

export function mergeThemeConfig(input?: ThemeInput): BrandingThemeConfig {
  if (!input) {
    return DEFAULT_THEME_CONFIG;
  }

  return {
    colors: {
      ...DEFAULT_THEME_CONFIG.colors,
      ...input.colors,
    },
    typography: {
      ...DEFAULT_THEME_CONFIG.typography,
      ...input.typography,
    },
    borderRadius: input.borderRadius ?? DEFAULT_THEME_CONFIG.borderRadius,
    colorMode: input.colorMode ?? DEFAULT_THEME_CONFIG.colorMode,
  };
}

const DEFAULT_HEADING_FONT =
  DEFAULT_THEME_CONFIG.typography?.headingFont ??
  'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const DEFAULT_BODY_FONT =
  DEFAULT_THEME_CONFIG.typography?.bodyFont ??
  'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const DEFAULT_FONT_SCALE = '1';
const DEFAULT_CONTROL_RADIUS = 'var(--hs-radius-md)';
const DEFAULT_SURFACE_RADIUS = 'var(--hs-radius-lg)';

/**
 * Converts a BrandingThemeConfig into CSS custom properties so client themes
 * override global design tokens without changing component code.
 */
export function resolveThemeVariables(input?: ThemeInput): ThemeCssVariables {
  const theme = mergeThemeConfig(input);
  const radiusKey = theme.borderRadius ?? 'md';
  const scaleKey = theme.typography?.scale ?? 'standard';

  return {
    '--hs-color-primary': theme.colors.primary,
    '--hs-color-on-primary': getContrastForeground(theme.colors.primary),
    '--hs-color-secondary': theme.colors.secondary,
    '--hs-color-on-secondary': getContrastForeground(theme.colors.secondary),
    '--hs-color-accent': theme.colors.accent,
    '--hs-color-on-accent': getContrastForeground(theme.colors.accent),
    '--hs-color-background': theme.colors.background,
    '--hs-color-surface': theme.colors.surface,
    '--hs-color-text': theme.colors.text,
    '--hs-color-muted-text': theme.colors.mutedText,
    '--hs-color-border': mixHex(theme.colors.background, theme.colors.text, 0.16),
    '--hs-font-heading': theme.typography?.headingFont ?? DEFAULT_HEADING_FONT,
    '--hs-font-body': theme.typography?.bodyFont ?? DEFAULT_BODY_FONT,
    '--hs-font-scale': SCALE_MAP[scaleKey] ?? DEFAULT_FONT_SCALE,
    '--hs-radius-control': RADIUS_MAP[radiusKey] ?? DEFAULT_CONTROL_RADIUS,
    '--hs-radius-surface': SURFACE_RADIUS_MAP[radiusKey] ?? DEFAULT_SURFACE_RADIUS,
  };
}

export function toThemeStyle(input?: ThemeInput): CSSProperties {
  return resolveThemeVariables(input) as CSSProperties;
}
