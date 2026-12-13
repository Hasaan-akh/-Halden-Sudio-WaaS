import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteShell } from '@/components/shell/SiteShell';
import { loadClientConfig } from '@/lib/client-config';
import { buildSiteMetadata } from '@/lib/seo';
import './globals.css';

export function generateMetadata(): Metadata {
  const config = loadClientConfig();
  return buildSiteMetadata(config);
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const config = loadClientConfig();

  return (
    <html lang={config.website.locale} suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-brand-background font-body text-brand-text antialiased"
      >
        <SiteShell config={config}>{children}</SiteShell>
      </body>
    </html>
  );
}
