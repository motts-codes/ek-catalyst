'use client';

import { clsx } from 'clsx';
import { ComponentPropsWithoutRef, forwardRef } from 'react';

import { Stream, Streamable } from '@/vibes/soul/lib/streamable';
import { animatedUnderlineClassName } from '@/vibes/soul/primitives/animated-underline';
import { Rating } from '@/vibes/soul/primitives/rating';

interface Props extends ComponentPropsWithoutRef<'button'> {
  /** Review count for the product; with none yet, five empty stars invite the first rating. */
  streamableNumberOfReviews: Streamable<number | null>;
  label?: string;
}

/**
 * "Write a Review" trigger for the PDP rating row. Rendered as the review modal's `asChild`
 * trigger, so it must be a real button that forwards the ref and the props Radix merges in
 * (onClick, aria-*, data-state). Until a product has its first review the button also shows
 * five empty stars, which fill red on hover, so shoppers see where to rate it.
 */
export const RateTrigger = forwardRef<HTMLButtonElement, Props>(function RateTriggerButton(
  { streamableNumberOfReviews, label = 'Write a Review', className, ...props },
  ref,
) {
  return (
    <button
      {...props}
      className={clsx(
        'group/rate flex cursor-pointer items-center gap-2 text-xs text-contrast-400',
        className,
      )}
      ref={ref}
      type="button"
    >
      <Stream fallback={null} value={streamableNumberOfReviews}>
        {(numberOfReviews) =>
          (numberOfReviews ?? 0) === 0 ? (
            // No reviews yet: quiet grey outlines (red would read as a rating), red on hover.
            <Rating
              className="[&_svg]:transition-colors [&_svg]:duration-300 group-hover/rate:[&_svg]:!text-primary [&_svg_path]:[stroke-opacity:1]"
              rating={0}
              showRating={false}
              size={16}
              tone="neutral"
            />
          ) : null
        }
      </Stream>
      <span className={animatedUnderlineClassName}>{label}</span>
    </button>
  );
});
