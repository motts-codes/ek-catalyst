import { SubmissionResult } from '@conform-to/react';
import { clsx } from 'clsx';
import { Phone, PhoneCall } from 'lucide-react';
import { ReactNode } from 'react';

import { Stream, Streamable } from '@/vibes/soul/lib/streamable';
import { InlineEmailForm } from '@/vibes/soul/primitives/inline-email-form';
import { Logo } from '@/vibes/soul/primitives/logo';
import * as Skeleton from '@/vibes/soul/primitives/skeleton';
import { ShowroomSelect } from '@/vibes/soul/sections/closing-band/showroom-select';
import { Link } from '~/components/link';

import { FooterMobileSections } from './mobile-sections';

interface Image {
  src: string;
  alt: string;
}

interface FooterLink {
  /** Omit to render the label as a red sub-heading inside the column (e.g. "Offers"). */
  href?: string;
  label: string;
  target?: string;
}

export interface Section {
  title?: string;
  /** Makes the column title a link to the column's hub page (Support → /support). */
  href?: string;
  links: FooterLink[];
}

interface SocialMediaLink {
  href: string;
  icon: ReactNode;
}

interface ContactInformation {
  address?: string;
  phone?: string;
}

type Action<State, Payload> = (state: Awaited<State>, payload: Payload) => State | Promise<State>;

export interface NewsletterBand {
  title: string;
  description?: string;
  placeholder?: string;
  submitLabel?: string;
  action: Action<{ lastResult: SubmissionResult | null; successMessage?: string }, FormData>;
}

export interface ContactPanel {
  /** Small line inside the phone pill, above the number ("Have a question? Call or text us 24/7"). */
  title: string;
  phone: { label: string; href: string };
  hoursTitle?: string;
  /** Small grey note beside the hours title ("Vary by showroom"). */
  hoursNote?: string;
  hours?: string[];
  showroomsTitle?: string;
  showrooms?: Array<{ name: string; href: string }>;
}

export interface FooterProps {
  logo: Streamable<string | Image | null>;
  sections: Streamable<Section[]>;
  copyright?: Streamable<string>;
  /** Legacy address/phone block, superseded by `contactPanel` when both are given. */
  contactInformation?: Streamable<ContactInformation>;
  paymentIcons?: Streamable<ReactNode[]>;
  /** Membership / compliance marks, left of the payment marks on the badge row. */
  trustBadges?: ReactNode[];
  socialMediaLinks?: Streamable<SocialMediaLink[]>;
  contactTitle?: string;
  className?: string;
  logoHref?: string;
  logoLabel?: string;
  logoWidth?: number;
  logoHeight?: number;
  /** "Subscribe to our newsletter" band above the footer. */
  newsletter?: NewsletterBand;
  /** One-line brand blurb under the logo. */
  description?: string;
  /** Phone pill over a white card with the hours and the showroom picker, under the logo. */
  contactPanel?: ContactPanel;
  /** Privacy · Terms · Accessibility, shown after the copyright in the legal strip. */
  legalLinks?: FooterLink[];
}

const RED = 'var(--button-primary-background,#d90716)';

const footerLinkClassName =
  'block rounded-lg py-1.5 text-[15px] leading-snug text-[var(--footer-link,hsl(var(--contrast-500)))] ring-[var(--footer-focus,hsl(var(--primary)))] transition-colors duration-300 hover:text-[var(--footer-link-hover,var(--button-primary-background,#d90716))] focus-visible:outline-0 focus-visible:ring-2';

const columnTitleClassName =
  'mb-3 block w-fit text-xs font-bold uppercase tracking-[0.12em] text-[var(--footer-section-title,hsl(var(--foreground)))]';

// Site footer, per the client's 18 Dec 2026 reference: newsletter band → a brand column (logo,
// blurb, the pale red contact box with the phone, hours and showroom picker) beside five link
// columns → a badge row (membership marks left, card marks right) → the legal strip with the
// social icons on the right. Phones get the brand column, then one collapsed row per link group.
// The previous layout lives in vibes/soul/sections/footer-legacy (FOOTER_VARIANT=legacy).
//
// Supports these CSS variables (defaults shown):
//   --footer-focus: hsl(var(--primary)); --footer-background: hsl(var(--background));
//   --footer-border-top: hsl(var(--contrast-100)); --footer-social-icon: hsl(var(--contrast-400));
//   --footer-social-icon-hover: hsl(var(--foreground)); --footer-section-title: hsl(var(--foreground));
//   --footer-link: hsl(var(--contrast-500)); --footer-link-hover: the brand red (as the main nav);
//   --footer-copyright: hsl(var(--contrast-500));
export const Footer = ({
  logo,
  sections: streamableSections,
  contactTitle = 'Contact Us',
  contactInformation: streamableContactInformation,
  paymentIcons: streamablePaymentIcons,
  trustBadges = [],
  socialMediaLinks: streamableSocialMediaLinks,
  copyright: streamableCopyright,
  className,
  logoHref = '#',
  logoLabel = 'Home',
  logoWidth = 200,
  logoHeight = 40,
  newsletter,
  description,
  contactPanel,
  legalLinks = [],
}: FooterProps) => {
  return (
    <footer
      className={clsx(
        'group/footer bg-[var(--footer-background,hsl(var(--background)))] @container',
        className,
      )}
    >
      {newsletter && (
        <div className="bg-foreground text-white">
          <div className="mx-auto flex max-w-screen-2xl flex-col gap-5 px-6 py-8 @xl:px-9 @3xl:flex-row @3xl:items-center @3xl:justify-between @4xl:px-14">
            <div className="max-w-2xl">
              <h3 className="font-heading text-xl font-medium leading-tight @xl:text-2xl">
                {newsletter.title}
              </h3>
              {Boolean(newsletter.description) && (
                <p className="mt-1.5 text-sm text-white/85">{newsletter.description}</p>
              )}
            </div>
            <InlineEmailForm
              action={newsletter.action}
              className="w-full @3xl:max-w-[21rem]"
              placeholder={newsletter.placeholder}
              submitLabel={newsletter.submitLabel}
            />
          </div>
        </div>
      )}

      <div className="mx-auto max-w-screen-2xl px-6 py-10 @xl:px-9 @4xl:px-14 @4xl:py-14">
        <Stream fallback={<FooterColumnsSkeleton />} value={streamableSections}>
          {(sections) => (
            <div className="grid gap-x-8 gap-y-10 @2xl:grid-cols-3 @5xl:grid-cols-[1.9fr_repeat(5,1fr)] @6xl:gap-x-10">
              {/* Brand column: logo, blurb, contact box. Spans the row until the six-column stage. */}
              <div className="@2xl:col-span-3 @5xl:col-span-1">
                <div className="@2xl:grid @2xl:grid-cols-2 @2xl:items-start @2xl:gap-8 @5xl:block">
                  <div>
                    <Logo
                      className="flex"
                      height={logoHeight}
                      href={logoHref}
                      label={logoLabel}
                      logo={logo}
                      width={logoWidth}
                    />
                    {Boolean(description) && (
                      <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-contrast-500">
                        {description}
                      </p>
                    )}
                    {!contactPanel && (
                      <Stream fallback={null} value={streamableContactInformation}>
                        {(contactInformation) =>
                          contactInformation?.address != null ||
                          contactInformation?.phone != null ? (
                            <div className="mt-4 text-sm">
                              <h3 className="font-semibold text-[var(--footer-contact-title,hsl(var(--contrast-500)))]">
                                {contactTitle}
                              </h3>
                              {Boolean(contactInformation.address) && (
                                <p>{contactInformation.address}</p>
                              )}
                              {Boolean(contactInformation.phone) && (
                                <p>{contactInformation.phone}</p>
                              )}
                            </div>
                          ) : null
                        }
                      </Stream>
                    )}
                  </div>
                  {contactPanel && (
                    <div className="mt-6 @2xl:mt-0 @5xl:mt-6">
                      <ContactBox contactPanel={contactPanel} />
                    </div>
                  )}
                </div>
              </div>

              {/* Link columns: open columns from @2xl, one collapsed row per group on phones. */}
              <div className="@2xl:hidden">
                <FooterMobileSections
                  items={sections
                    .filter((section) => section.title != null && section.title !== '')
                    .map((section) => ({
                      title: section.title ?? '',
                      children: <SectionLinks links={section.links} phone />,
                    }))}
                />
              </div>
              {sections.map(({ title, href, links }, i) => (
                <div className="hidden @2xl:block" key={i}>
                  {title != null && href != null && href !== '' && (
                    <Link
                      className={clsx(
                        columnTitleClassName,
                        'rounded-lg ring-[var(--footer-focus,hsl(var(--primary)))] transition-colors duration-300 hover:text-[var(--footer-link-hover,var(--button-primary-background,#d90716))] focus-visible:outline-0 focus-visible:ring-2',
                      )}
                      href={href}
                    >
                      {title}
                    </Link>
                  )}
                  {title != null && (href == null || href === '') && (
                    <span className={columnTitleClassName}>{title}</span>
                  )}
                  <SectionLinks links={links} />
                </div>
              ))}
            </div>
          )}
        </Stream>
      </div>

      {/* Badge row: membership / compliance marks left, card and review marks right. */}
      {(trustBadges.length > 0 || streamablePaymentIcons != null) && (
        <div className="border-t border-[var(--footer-border-top,hsl(var(--contrast-100)))]">
          <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 pt-7 @xl:px-9 @4xl:px-14">
            {trustBadges.length > 0 && (
              <div className="flex flex-wrap items-center gap-4">{trustBadges}</div>
            )}
            <Stream fallback={<PaymentIconsSkeleton />} value={streamablePaymentIcons}>
              {(paymentIcons) =>
                paymentIcons != null ? (
                  <div className="flex flex-wrap items-center gap-2">{paymentIcons}</div>
                ) : null
              }
            </Stream>
          </div>
        </div>
      )}

      {/* Legal strip: copyright and legal links left, social icons right. */}
      <div className="mx-auto flex max-w-screen-2xl flex-col-reverse gap-5 px-6 pb-8 pt-6 @xl:px-9 @3xl:flex-row @3xl:items-center @3xl:justify-between @4xl:px-14">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[var(--footer-copyright,hsl(var(--contrast-500)))]">
          <Stream fallback={<CopyrightSkeleton />} value={streamableCopyright}>
            {(copyright) => (copyright != null ? <span>{copyright}</span> : null)}
          </Stream>
          {legalLinks.map((link) =>
            link.href != null && link.href !== '' ? (
              <Link
                className="rounded transition-colors hover:text-[var(--button-primary-background,#d90716)] focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-[var(--footer-focus,hsl(var(--primary)))]"
                href={link.href}
                key={link.label}
              >
                {link.label}
              </Link>
            ) : (
              <span key={link.label}>{link.label}</span>
            ),
          )}
        </div>
        <Stream fallback={<SocialMediaLinksSkeleton />} value={streamableSocialMediaLinks}>
          {(socialMediaLinks) =>
            socialMediaLinks != null && socialMediaLinks.length > 0 ? (
              <div className="flex items-center gap-2.5">
                {socialMediaLinks.map(({ href, icon }, i) => (
                  <Link
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-contrast-200 fill-[var(--footer-social-icon,hsl(var(--contrast-400)))] p-2 ring-[var(--footer-focus,hsl(var(--primary)))] transition-colors duration-300 ease-out hover:border-foreground hover:fill-[var(--footer-social-icon-hover,hsl(var(--foreground)))] focus-visible:outline-0 focus-visible:ring-2 [&_svg]:h-4 [&_svg]:w-4"
                    href={href}
                    key={i}
                  >
                    {icon}
                  </Link>
                ))}
              </div>
            ) : null
          }
        </Stream>
      </div>
    </footer>
  );
};

// `phone`: the open accordion row on small screens, where the links sit in two columns at a
// slightly larger size (thumb targets); sub-headings such as "Offers" span both columns.
function SectionLinks({ links, phone = false }: { links: FooterLink[]; phone?: boolean }) {
  return (
    <ul className={clsx(phone && 'grid grid-cols-2 gap-x-6')}>
      {links.map((link, idx) => (
        <li className={clsx(phone && link.href == null && 'col-span-2')} key={idx}>
          {link.href != null && link.href !== '' ? (
            <Link
              className={clsx(footerLinkClassName, phone && 'py-2 text-base')}
              href={link.href}
              rel={link.target === '_blank' ? 'noopener noreferrer' : undefined}
              target={link.target}
            >
              {link.label}
            </Link>
          ) : (
            <span
              className={clsx(
                'mb-1.5 mt-4 block text-xs font-bold uppercase tracking-[0.12em]',
                phone ? 'text-[13px]' : 'text-xs',
              )}
              style={{ color: RED }}
            >
              {link.label}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

// The contact box, after the client's mockup: the phone pill (pale red, the phone in a pink disc
// flush to the left edge; on hover a red fill swipes in, the disc goes dark red, the text reverses
// to white and the phone turns 25° and rings) sits over the top edge of a white card with a pink
// hairline, which holds the hours and the showroom picker.
function ContactBox({ contactPanel }: { contactPanel: ContactPanel }) {
  return (
    <div className="relative @container">
      <Link
        className="group relative isolate z-10 inline-flex h-[64px] max-w-full items-center gap-3 overflow-hidden rounded-full border-[0.5px] border-[#d90716]/50 bg-[#fdf3f5] pr-5 text-foreground ring-[var(--footer-focus,hsl(var(--primary)))] ring-offset-2 transition-colors duration-300 before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:rounded-full before:bg-[var(--button-primary-background,#d90716)] before:transition-transform before:duration-500 before:ease-smooth before:content-[''] hover:border-[var(--button-primary-background,#d90716)] hover:text-white hover:before:translate-x-0 focus-visible:outline-0 focus-visible:ring-2 @[20rem]:h-[72px]"
        href={contactPanel.phone.href}
      >
        <span className="flex aspect-square h-full shrink-0 items-center justify-center rounded-full bg-[#eea3a8] text-white transition-colors duration-300 group-hover:bg-[#9f3632]">
          <span className="flex transition-transform duration-300 ease-smooth group-hover:rotate-[25deg]">
            <Phone aria-hidden className="group-hover:hidden" size={31} strokeWidth={1.75} />
            <PhoneCall
              aria-hidden
              className="hidden group-hover:block group-hover:animate-phone-ring motion-reduce:group-hover:animate-none"
              size={31}
              strokeWidth={1.75}
            />
          </span>
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="whitespace-nowrap text-[11px] leading-none tracking-tight text-contrast-500 transition-colors group-hover:text-white @[20rem]:text-xs">
            {contactPanel.title}
          </span>
          <span className="mt-2 whitespace-nowrap font-heading text-[24px] font-bold leading-none tracking-tight @[20rem]:mt-2.5 @[20rem]:text-[30px]">
            {contactPanel.phone.label}
          </span>
        </span>
      </Link>
      {/* The card starts under the pill's midline, inset from the disc so the disc overhangs it. */}
      <div className="-mt-8 ml-3 rounded-2xl border border-[#d90716]/25 bg-white px-6 pb-6 pt-12 @[20rem]:-mt-9 @[20rem]:ml-4 @[20rem]:pt-14">
        {contactPanel.hours && contactPanel.hours.length > 0 && (
          <div className="text-[15px] leading-snug text-contrast-500">
            {Boolean(contactPanel.hoursTitle) && (
              <span className="mb-1.5 flex flex-wrap items-baseline gap-x-2">
                <span className="text-base font-semibold text-foreground">
                  {contactPanel.hoursTitle}
                </span>
                {Boolean(contactPanel.hoursNote) && (
                  <span className="text-sm text-contrast-400">{contactPanel.hoursNote}</span>
                )}
              </span>
            )}
            {contactPanel.hours.map((line) => (
              <span className="mt-1 block" key={line}>
                {line}
              </span>
            ))}
          </div>
        )}
        {contactPanel.showrooms && contactPanel.showrooms.length > 0 && (
          <div className="mt-5">
            {Boolean(contactPanel.showroomsTitle) && (
              <span className="mb-2.5 block text-base font-semibold text-foreground">
                {contactPanel.showroomsTitle}
              </span>
            )}
            <ShowroomSelect
              className="w-full justify-between"
              label="Select showroom"
              showrooms={contactPanel.showrooms}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function SocialMediaLinksSkeleton() {
  return (
    <Skeleton.Root className="group-has-[[data-pending]]/footer:animate-pulse" pending>
      <div className="flex items-center gap-2.5" data-pending>
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton.Box className="h-10 w-10 rounded-full" key={idx} />
        ))}
      </div>
    </Skeleton.Root>
  );
}

function FooterColumnsSkeleton() {
  return (
    <Skeleton.Root
      className="grid grid-cols-2 gap-x-8 gap-y-10 @container-normal group-has-[[data-pending]]/footer:animate-pulse @2xl:grid-cols-3 @5xl:grid-cols-[1.9fr_repeat(5,1fr)]"
      pending
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div data-pending key={idx}>
          <div className="mb-3 flex items-center">
            <Skeleton.Text characterCount={10} className="rounded" />
          </div>
          <ul>
            {Array.from({ length: 6 }).map((_row, row) => (
              <li className="py-1.5 text-sm" key={row}>
                <Skeleton.Text characterCount={12} className="rounded" />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Skeleton.Root>
  );
}

function CopyrightSkeleton() {
  return (
    <Skeleton.Root
      className="text-sm @container-normal group-has-[[data-pending]]/footer:animate-pulse"
      pending
    >
      <Skeleton.Text characterCount={24} className="rounded" data-pending />
    </Skeleton.Root>
  );
}

function PaymentIconsSkeleton() {
  return (
    <Skeleton.Root
      className="flex flex-wrap gap-2 @container-normal group-has-[[data-pending]]/footer:animate-pulse"
      pending
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <Skeleton.Box className="h-6 w-[2.1875rem] rounded" data-pending key={idx} />
      ))}
    </Skeleton.Root>
  );
}
