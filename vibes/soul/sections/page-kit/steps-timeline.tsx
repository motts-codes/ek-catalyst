'use client';

import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';

interface Props {
  steps: Array<{ title: string; description: string }>;
  /** `row`: from tablet up the steps sit side by side with the line running across. */
  layout?: 'column' | 'row';
  /** Inside the EK red box: white numbers on the panel red, a translucent white line. */
  onRed?: boolean;
  className?: string;
}

const STEP_DELAY_MS = 220;

// Numbered steps down a line: each number is joined to the next by a hairline, and the steps
// appear one after another once the list scrolls into view (all at once with reduced motion).
export function StepsTimeline({ steps, layout = 'column', onRed = false, className }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = list.current;

    if (!node) return;

    if (!('IntersectionObserver' in window)) {
      setShown(true);

      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  const row = layout === 'row';

  return (
    <ol
      className={clsx(
        row
          ? ['grid gap-8 @3xl:gap-10', steps.length === 4 ? '@3xl:grid-cols-4' : '@3xl:grid-cols-3']
          : 'space-y-8',
        className,
      )}
      data-shown={shown}
      ref={list}
    >
      {steps.map((step, index) => {
        const last = index === steps.length - 1;

        return (
          <li
            className={clsx(
              'relative flex gap-4 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none',
              row && '@3xl:flex-col @3xl:gap-5',
              shown ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
            )}
            key={step.title}
            style={{ transitionDelay: shown ? `${index * STEP_DELAY_MS}ms` : '0ms' }}
          >
            {/* The line to the next number: grows down from this one as the next appears. */}
            {!last && (
              <span
                aria-hidden
                className={clsx(
                  'absolute left-4 top-8 h-[calc(100%+2rem)] w-px origin-top -translate-x-px transition-transform duration-500 ease-out motion-reduce:transition-none',
                  onRed ? 'bg-white/40' : 'bg-[#fcb6bb]',
                  // Side by side: the line runs from this number across the gap to the next one.
                  row &&
                    '@3xl:left-8 @3xl:top-4 @3xl:h-px @3xl:w-[calc(100%+2.5rem-2rem)] @3xl:origin-left @3xl:-translate-y-px @3xl:translate-x-0',
                  shown ? 'scale-x-100 scale-y-100' : 'scale-y-0',
                  !shown && row && '@3xl:scale-x-0 @3xl:scale-y-100',
                )}
                style={{ transitionDelay: shown ? `${index * STEP_DELAY_MS + 150}ms` : '0ms' }}
              />
            )}
            <span
              className={clsx(
                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-4',
                onRed
                  ? 'bg-white text-[#9f3632] ring-[#9f3632]'
                  : 'bg-[var(--button-primary-background,#d90716)] text-white ring-white',
              )}
            >
              {index + 1}
            </span>
            <div className={clsx('pt-1', row && '@3xl:pt-0')}>
              <p
                className={clsx('font-semibold leading-tight', row && 'font-heading @3xl:text-lg')}
              >
                {step.title}
              </p>
              <p
                className={clsx(
                  'mt-1 text-sm leading-relaxed',
                  onRed ? 'text-white/85' : 'text-contrast-500',
                )}
              >
                {step.description}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
