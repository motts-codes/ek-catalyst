import { ArrowRight } from 'lucide-react';

import { Stream, type Streamable } from '@/vibes/soul/lib/streamable';
import { type CabinetLine, CabinetLineCard } from '@/vibes/soul/sections/cabinet-lines';
import { Link } from '~/components/link';

export interface SearchPageMatch {
  title: string;
  description: string;
  href: string;
}

export interface SearchFaqMatch {
  question: string;
  href: string;
}

export interface SearchMatchesData {
  collections: CabinetLine[];
  pages: SearchPageMatch[];
  faq: SearchFaqMatch[];
}

interface Props {
  term: string;
  matches: Streamable<SearchMatchesData>;
}

const headingClassName = 'font-heading text-lg font-bold leading-tight text-foreground @xl:text-xl';

// Our own matches for a search term, above BigCommerce's product results: cabinet collections
// (door style / finish), code pages and FAQ answers. Renders nothing when nothing matches, so an
// ordinary product search looks exactly as before.
export function SearchMatches({ term, matches }: Props) {
  return (
    <Stream fallback={null} value={matches}>
      {({ collections, pages, faq }) => {
        if (collections.length + pages.length + faq.length === 0) return null;

        return (
          <section
            aria-label={`Site matches for ${term}`}
            className="border-b border-contrast-100 bg-white @container"
          >
            <div className="mx-auto max-w-screen-2xl px-6 py-8 @xl:px-9 @4xl:px-14 @4xl:py-10">
              {collections.length > 0 && (
                <div>
                  <h2 className={headingClassName}>Collections for “{term}”</h2>
                  <ul className="mt-4 grid grid-cols-2 gap-4 @2xl:grid-cols-3 @5xl:grid-cols-4">
                    {collections.map((line) => (
                      <li key={line.href}>
                        <CabinetLineCard line={line} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(pages.length > 0 || faq.length > 0) && (
                <div
                  className={
                    collections.length > 0
                      ? 'mt-8 grid gap-8 @3xl:grid-cols-2'
                      : 'grid gap-8 @3xl:grid-cols-2'
                  }
                >
                  {pages.length > 0 && (
                    <div>
                      <h2 className={headingClassName}>Pages</h2>
                      <ul className="mt-3 divide-y divide-contrast-100">
                        {pages.map((page) => (
                          <li key={page.href}>
                            <Link
                              className="group flex items-start justify-between gap-4 py-3 text-sm"
                              href={page.href}
                            >
                              <span>
                                <span className="font-medium text-foreground group-hover:underline">
                                  {page.title}
                                </span>
                                {page.description !== '' && (
                                  <span className="mt-0.5 line-clamp-2 block text-contrast-500">
                                    {page.description}
                                  </span>
                                )}
                              </span>
                              <ArrowRight
                                aria-hidden
                                className="mt-0.5 size-4 shrink-0 text-contrast-400 transition-transform group-hover:translate-x-0.5"
                              />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {faq.length > 0 && (
                    <div>
                      <h2 className={headingClassName}>From the FAQ</h2>
                      <ul className="mt-3 divide-y divide-contrast-100">
                        {faq.map((item) => (
                          <li key={item.href}>
                            <Link
                              className="group flex items-start justify-between gap-4 py-3 text-sm font-medium text-foreground"
                              href={item.href}
                            >
                              <span className="group-hover:underline">{item.question}</span>
                              <ArrowRight
                                aria-hidden
                                className="mt-0.5 size-4 shrink-0 text-contrast-400 transition-transform group-hover:translate-x-0.5"
                              />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        );
      }}
    </Stream>
  );
}
