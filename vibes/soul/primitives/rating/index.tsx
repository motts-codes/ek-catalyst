import { clsx } from 'clsx';

/**
 * `neutral` (default): grey stars, filled solid. `brand`: a thin red outline with a light red fill,
 * the quieter look the product cards use.
 */
export type RatingTone = 'neutral' | 'brand';

export interface Props {
  showRating?: boolean;
  rating: number;
  numberOfReviews?: number;
  showNumberOfReviews?: boolean;
  className?: string;
  /** Star size in px (the SVG is 20 on a 20 viewBox). */
  size?: number;
  tone?: RatingTone;
}

interface StarType {
  type: 'empty' | 'half' | 'full';
  size?: number;
  tone?: RatingTone;
}

const STAR =
  'M9.99984 1.66669L12.5748 6.88335L18.3332 7.72502L14.1665 11.7834L15.1498 17.5167L9.99984 14.8084L4.84984 17.5167L5.83317 11.7834L1.6665 7.72502L7.42484 6.88335L9.99984 1.66669Z';
const STAR_LEFT_HALF =
  'M10.0003 1.6665V14.8082L4.85033 17.5165L5.83366 11.7832L1.66699 7.72484L7.42533 6.88317L10.0003 1.6665Z';

// Brand tone: the outline is the brand red (currentColor), the fill a light tint of it.
const BRAND_FILL = 'var(--rating-brand-fill, #f9d0d4)';

export const Star = ({ type, size = 20, tone = 'neutral' }: StarType) => {
  const fill = tone === 'brand' ? BRAND_FILL : 'currentColor';
  const paths = {
    empty: (
      <path
        d={STAR}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={tone === 'brand' ? 0.6 : 0.4}
      />
    ),
    half: (
      <>
        <path d={STAR} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
        <path d={STAR_LEFT_HALF} fill={fill} />
      </>
    ),
    full: (
      <path
        d={STAR}
        fill={fill}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  };

  return (
    <svg
      className={clsx(
        'inline-block',
        tone === 'brand' ? 'text-[var(--button-primary-background,#d90716)]' : 'text-contrast-400',
      )}
      fill="none"
      height={size}
      viewBox="0 0 20 20"
      width={size}
    >
      {paths[type]}
    </svg>
  );
};

export const Rating = function Rating({
  showRating = true,
  rating,
  numberOfReviews,
  showNumberOfReviews = true,
  className,
  size,
  tone,
}: Readonly<Props>) {
  const adjustedRating = Math.min(rating, 5);

  const stars: Array<StarType['type']> = Array.from({ length: 5 }, (_, index) => {
    if (index < Math.floor(adjustedRating)) return 'full';
    if (index < Math.ceil(adjustedRating)) return 'half';

    return 'empty';
  });

  return (
    <div className={clsx('flex items-center', className)}>
      {stars.map((type, index) => (
        <Star key={index} size={size} tone={tone} type={type} />
      ))}

      {showRating && (
        <div className="flex items-center gap-1">
          <span className="ml-2 flex h-6 shrink-0 items-center justify-center text-xs font-semibold text-contrast-400">
            {adjustedRating % 1 !== 0 ? adjustedRating.toFixed(1) : adjustedRating}
          </span>
          {showNumberOfReviews && numberOfReviews != null && (
            <div className="flex items-center gap-1">
              <span className="mx-1 h-4 w-px bg-contrast-200" />
              <span className="text-xs text-contrast-500">
                {numberOfReviews === 0
                  ? 'No reviews'
                  : `${numberOfReviews} ${numberOfReviews === 1 ? 'review' : 'reviews'}`}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
