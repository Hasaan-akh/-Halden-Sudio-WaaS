import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Button,
  Container,
  DEMO_THEME_PRESETS,
  getContrastForeground,
  Heading,
  Link,
  resolveThemeVariables,
  Section,
  ThemeProvider,
} from '../index.js';

describe('@halden-studio/core design system', () => {
  it('resolves CSS theme variables and contrast foregrounds', () => {
    const vars = resolveThemeVariables({
      colors: {
        primary: '#0f172a',
        accent: '#facc15',
      },
      typography: {
        headingFont: 'Georgia, serif',
        scale: 'relaxed',
      },
      borderRadius: 'full',
      colorMode: 'dark',
    });

    assert.equal(vars['--hs-color-primary'], '#0f172a');
    assert.equal(vars['--hs-color-on-primary'], '#ffffff');
    assert.equal(vars['--hs-color-accent'], '#facc15');
    assert.equal(vars['--hs-color-on-accent'], '#0f172a');
    assert.equal(vars['--hs-font-heading'], 'Georgia, serif');
    assert.equal(vars['--hs-font-scale'], '1.06');
    assert.equal(vars['--hs-radius-control'], 'var(--hs-radius-full)');
    assert.equal(getContrastForeground('#111827'), '#ffffff');
    assert.equal(getContrastForeground('#f8fafc'), '#0f172a');
  });

  it('renders ThemeProvider with overridden CSS variables and semantic components', () => {
    const warmPreset = DEMO_THEME_PRESETS[1]!;

    const html = renderToStaticMarkup(
      <ThemeProvider theme={warmPreset.theme}>
        <Section spacing="lg" surface="surface">
          <Container size="wide">
            <Heading as="h1" size="display">
              Design System Title
            </Heading>
            <Button variant="primary" size="lg">
              Primary Action
            </Button>
            <Link href="https://example.com" external variant="button" buttonVariant="outline">
              External Docs
            </Link>
          </Container>
        </Section>
      </ThemeProvider>
    );

    assert.match(html, /--hs-color-primary:#7c2d12/);
    assert.match(html, /data-theme-mode="light"/);
    assert.match(html, /<section[^>]*>/);
    assert.match(html, /max-w-7xl/);
    assert.match(html, /<h1[^>]*>Design System Title<\/h1>/);
    assert.match(html, /<button[^>]*type="button"[^>]*>Primary Action<\/button>/);
    assert.match(html, /target="_blank"/);
    assert.match(html, /rel="noopener noreferrer"/);
  });
});
