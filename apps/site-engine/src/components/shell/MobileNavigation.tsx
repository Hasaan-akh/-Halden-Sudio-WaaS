'use client';

import { useEffect, useId, useState } from 'react';
import { Button, Link } from '@halden-studio/core';
import type { ActionLink, NavigationItem } from '@halden-studio/shared-types';

export interface MobileNavigationProps {
  items: NavigationItem[];
  primaryCta?: ActionLink;
  phone: string;
}

export function MobileNavigation({
  items,
  primaryCta,
  phone,
}: MobileNavigationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <div className="md:hidden">
      <Button
        variant="outline"
        size="sm"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {isOpen ? 'Close' : 'Menu'}
      </Button>

      {isOpen ? (
        <nav
          id={menuId}
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full z-40 border-b border-brand-border bg-brand-background px-5 py-5 shadow-token-lg"
        >
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={`${item.label}-${item.href}`}>
                <Link
                  href={item.href}
                  external={item.external}
                  variant="nav"
                  className="block py-1 text-base"
                  onClick={() => setIsOpen(false)}
                >
                  {item.label}
                </Link>
                {item.children && item.children.length > 0 ? (
                  <ul className="mt-1.5 space-y-1.5 border-l border-brand-border pl-4">
                    {item.children.map((child) => (
                      <li key={`${child.label}-${child.href}`}>
                        <Link
                          href={child.href}
                          external={child.external}
                          variant="muted"
                          className="block py-1 text-sm no-underline"
                          onClick={() => setIsOpen(false)}
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-col gap-3 border-t border-brand-border pt-4">
            <Link
              href={`tel:${phone.replace(/[^+\d]/g, '')}`}
              variant="muted"
              className="text-sm font-medium no-underline"
              onClick={() => setIsOpen(false)}
            >
              Call {phone}
            </Link>

            {primaryCta ? (
              <Link
                href={primaryCta.href}
                external={primaryCta.external}
                variant="button"
                buttonVariant="primary"
                buttonSize="md"
                className="w-full"
                onClick={() => setIsOpen(false)}
              >
                {primaryCta.label}
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
