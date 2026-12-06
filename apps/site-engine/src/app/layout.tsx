import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Halden Studio — Core Design System Demo',
  description:
    'Demonstration of @halden-studio/core design tokens, configurable themes, and UI primitives.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-brand-background font-body text-brand-text antialiased">
        {children}
      </body>
    </html>
  );
}
