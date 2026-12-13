import type { ReactNode } from 'react';
import { ThemeProvider } from '@halden-studio/core';
import type { SupportedClientConfig } from '../../lib/client-config';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export interface SiteShellProps {
  config: SupportedClientConfig;
  children: ReactNode;
}

export function SiteShell({ config, children }: SiteShellProps) {
  return (
    <ThemeProvider theme={config.branding} className="flex min-h-screen flex-col">
      <SiteHeader
        business={config.business}
        contact={config.contact}
        navigation={config.website.navigation}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter
        business={config.business}
        contact={config.contact}
        navigation={config.website.navigation}
        footer={config.website.footer}
        serviceAreas={config.serviceAreas}
      />
    </ThemeProvider>
  );
}
