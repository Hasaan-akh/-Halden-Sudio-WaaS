'use client';

import { useState } from 'react';
import {
  Button,
  Container,
  DEMO_THEME_PRESETS,
  Heading,
  Link,
  resolveThemeVariables,
  Section,
  ThemeProvider,
  type ThemePreset,
} from '@halden-studio/core';

export function DesignSystemDemo() {
  const [activePresetId, setActivePresetId] = useState<ThemePreset['id']>('slate-studio');
  const activePreset =
    DEMO_THEME_PRESETS.find((preset) => preset.id === activePresetId) ??
    DEMO_THEME_PRESETS[0]!;
  const resolvedVars = resolveThemeVariables(activePreset.theme);

  return (
    <ThemeProvider theme={activePreset.theme} className="min-h-screen">
      {/* Header / Theme Switcher Bar */}
      <Section id="top" spacing="sm" surface="surface" className="border-b border-brand-border">
        <Container size="wide">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-muted">
                @halden-studio/core · Design System Demo
              </p>
              <Heading as="h1" size="xl" className="mt-1">
                Core Tokens, Themes &amp; UI Primitives
              </Heading>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Theme presets">
              {DEMO_THEME_PRESETS.map((preset) => {
                const isActive = preset.id === activePreset.id;
                return (
                  <Button
                    key={preset.id}
                    variant={isActive ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setActivePresetId(preset.id)}
                    aria-pressed={isActive}
                  >
                    {preset.label}
                  </Button>
                );
              })}
            </div>
          </div>
          <p className="mt-3 text-sm text-brand-muted">{activePreset.description}</p>
        </Container>
      </Section>

      {/* Typography & Heading Scale */}
      <Section spacing="md" surface="default">
        <Container size="wide">
          <Heading as="h2" size="lg" className="mb-6">
            Typography &amp; Semantic Headings
          </Heading>
          <div className="space-y-4 rounded-surface border border-brand-border bg-brand-surface p-6 shadow-token-sm">
            <Heading as="h2" size="display">
              Display Heading Scale
            </Heading>
            <Heading as="h2" size="xl">
              XL Section Heading
            </Heading>
            <Heading as="h3" size="lg">
              Large Card Heading
            </Heading>
            <Heading as="h4" size="md" tone="muted">
              Medium Muted Subheading
            </Heading>
            <p className="max-w-2xl text-base leading-[var(--hs-leading-normal)] text-brand-muted">
              Body copy uses <code>--hs-font-body</code> and scales smoothly across mobile,
              tablet, and desktop breakpoints while inheriting colors from CSS variables.
            </p>
          </div>
        </Container>
      </Section>

      {/* Buttons & Links */}
      <Section spacing="md" surface="surface">
        <Container size="wide">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-surface border border-brand-border bg-brand-background p-6 shadow-token-sm">
              <Heading as="h2" size="lg" className="mb-4">
                Buttons
              </Heading>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="accent">Accent</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-brand-border pt-4">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg">Large</Button>
                <Button disabled>Disabled</Button>
              </div>
            </div>

            <div className="rounded-surface border border-brand-border bg-brand-background p-6 shadow-token-sm">
              <Heading as="h2" size="lg" className="mb-4">
                Links &amp; Navigation
              </Heading>
              <div className="flex flex-wrap items-center gap-5">
                <Link href="#tokens" variant="default">
                  Default Link
                </Link>
                <Link href="#tokens" variant="muted">
                  Muted Link
                </Link>
                <Link href="#tokens" variant="nav">
                  Navigation Link
                </Link>
                <Link href="#tokens" variant="button" buttonVariant="accent" buttonSize="sm">
                  Button Link
                </Link>
                <Link href="https://example.com" external variant="default">
                  External Link ↗
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Primary Surface Contrast Check & Live Tokens */}
      <Section id="tokens" spacing="md" surface="primary">
        <Container size="wide">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <Heading as="h2" size="xl" tone="inverse">
                Primary Surface Section
              </Heading>
              <p className="mt-2 max-w-2xl text-sm opacity-90">
                Foreground text automatically adapts for contrast using{' '}
                <code>--hs-color-on-primary</code> whenever a theme overrides the primary color.
              </p>
            </div>
            <Link href="#top" variant="button" buttonVariant="accent" buttonSize="md">
              Back to Top
            </Link>
          </div>
        </Container>
      </Section>

      {/* Active CSS Variables Readout */}
      <Section spacing="md" surface="default">
        <Container size="wide">
          <Heading as="h2" size="lg" className="mb-4">
            Active CSS Design Tokens ({activePreset.label})
          </Heading>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(resolvedVars).map(([token, value]) => (
              <div
                key={token}
                className="flex items-center justify-between gap-3 rounded-control border border-brand-border bg-brand-surface px-4 py-3 text-xs"
              >
                <code className="font-semibold text-brand-text">{token}</code>
                <span className="truncate text-brand-muted">{value}</span>
              </div>
            ))}
          </div>
        </Container>
      </Section>
    </ThemeProvider>
  );
}
