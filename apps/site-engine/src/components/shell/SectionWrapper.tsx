import type { ReactNode } from 'react';

export interface SectionWrapperProps {
  sectionType: string;
  children: ReactNode;
}

export function SectionWrapper({ sectionType, children }: SectionWrapperProps) {
  if (children === null || children === undefined || children === false) {
    return null;
  }

  return (
    <div data-section-type={sectionType} className="scroll-mt-20">
      {children}
    </div>
  );
}
