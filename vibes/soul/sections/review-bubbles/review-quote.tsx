'use client';

import { Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Modal } from '@/vibes/soul/primitives/modal';

// The quote on a review card, clamped to six lines. When it is actually cut off, a "Read more"
// link opens the whole review in a dialog, so the row's cards keep one height and nothing scrolls
// inside a card.
export function ReviewQuote({
  quote,
  name,
  stars,
  readMoreLabel = 'Read more',
}: {
  quote: string;
  name: string;
  stars: number;
  readMoreLabel?: string;
}) {
  const ref = useRef<HTMLQuoteElement>(null);
  const [clamped, setClamped] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const element = ref.current;

    if (!element) return;

    const check = () => setClamped(element.scrollHeight > element.clientHeight + 1);

    check();

    const observer = new ResizeObserver(check);

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <>
      <blockquote
        className="line-clamp-6 flex-1 text-[15px] leading-relaxed @xl:text-base"
        ref={ref}
      >
        {quote}
      </blockquote>
      {clamped && (
        <button
          className="mt-2 w-fit rounded text-sm font-semibold text-[var(--button-primary-background,#d90716)] underline-offset-4 hover:underline focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)]"
          onClick={() => setOpen(true)}
          type="button"
        >
          {readMoreLabel}
        </button>
      )}
      <Modal className="w-full max-w-2xl" isOpen={open} setOpen={setOpen} title={name}>
        <div
          aria-label={`${stars} out of 5 stars`}
          className="mb-4 flex gap-0.5 text-[#f5a623]"
          role="img"
        >
          {Array.from({ length: 5 }).map((_, index) => (
            <Star
              aria-hidden
              className={index < stars ? 'fill-current' : 'opacity-25'}
              key={index}
              size={16}
            />
          ))}
        </div>
        <blockquote className="text-base leading-relaxed text-foreground">{quote}</blockquote>
      </Modal>
    </>
  );
}
