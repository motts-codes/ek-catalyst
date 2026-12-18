'use client';

import {
  type ComponentPropsWithoutRef,
  createContext,
  type PropsWithChildren,
  useContext,
} from 'react';

import { Footer } from '@/vibes/soul/sections/footer';
import { Footer as LegacyFooter } from '@/vibes/soul/sections/footer-legacy';

import { mergeSections } from '../../utils/merge-sections';

type FooterProps = ComponentPropsWithoutRef<typeof Footer>;

// MakeswiftFooter does not support streamable sections
export type FooterVariant = 'current' | 'legacy';

type ContextProps = Omit<FooterProps, 'sections' | 'logo'> & {
  logo: Awaited<FooterProps['logo']>;
  sections: Awaited<FooterProps['sections']>;
  /** `legacy` renders the pre-18 Dec 2026 footer (vibes/soul/sections/footer-legacy). */
  variant?: FooterVariant;
};

const PropsContext = createContext<ContextProps>({
  logo: null,
  sections: [],
});

export const PropsContextProvider = ({
  value,
  children,
}: PropsWithChildren<{ value: ContextProps }>) => (
  <PropsContext.Provider value={value}>{children}</PropsContext.Provider>
);

interface Props {
  logo: {
    show: boolean;
    src?: string;
    width: number;
    height: number;
    alt: string;
  };
  sections: Array<{
    title: string;
    links: Array<{
      label: string;
      link: { href: string; target?: string };
    }>;
  }>;
  copyright?: string;
}

function combineSections(
  passedSections: ContextProps['sections'],
  makeswiftSections: Props['sections'],
): ContextProps['sections'] {
  // Ignore empty Makeswift sections (a freshly added "Section" with no links yet) so they don't
  // render as blank columns.
  return mergeSections(
    passedSections,
    makeswiftSections
      .filter(({ links }) => links.length > 0)
      .map(({ title, links }) => ({
        title,
        links: links.map(({ label, link }) => ({ label, href: link.href, target: link.target })),
      })),
    (left, right) => ({ ...left, links: [...left.links, ...right.links] }),
  );
}

export const MakeswiftFooter = ({ logo, sections, copyright }: Props) => {
  const { variant = 'current', ...passedProps } = useContext(PropsContext);
  const logoObject = logo.src ? { src: logo.src, alt: logo.alt } : passedProps.logo;
  const Component = variant === 'legacy' ? LegacyFooter : Footer;

  return (
    <Component
      {...passedProps}
      copyright={copyright ?? passedProps.copyright}
      logo={logo.show ? logoObject : null}
      logoHeight={logo.show ? logo.height : 0}
      logoWidth={logo.show ? logo.width : 0}
      sections={combineSections(passedProps.sections, sections)}
    />
  );
};
