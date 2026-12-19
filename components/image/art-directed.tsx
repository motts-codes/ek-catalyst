import { getImageProps } from 'next/image';

export interface ArtDirectedSource {
  src: string;
  width: number;
  height: number;
}

interface Props {
  alt: string;
  /** Shown from the `minWidth` media query up. */
  desktop: ArtDirectedSource;
  /** Shown below `minWidth`. The phone never downloads the desktop file. */
  mobile: ArtDirectedSource;
  /** CSS width at which the desktop artwork takes over. Default 48rem (768px). */
  minWidth?: string;
  sizes?: string;
  className?: string;
  preload?: boolean;
}

// Two crops of one image, picked by the browser with <picture>, so a phone downloads only the
// mobile file and a desktop only the wide one. Both go through Next's image optimizer like a
// normal <Image>; only the markup differs (next/image alone cannot do art direction).
export function ArtDirectedImage({
  alt,
  desktop,
  mobile,
  minWidth = '48rem',
  sizes,
  className,
  preload = false,
}: Props) {
  const shared = { alt, preload, sizes };
  const {
    props: { srcSet: desktopSrcSet, ...img },
  } = getImageProps({ ...shared, ...desktop });
  const {
    props: { srcSet: mobileSrcSet },
  } = getImageProps({ ...shared, ...mobile });

  return (
    <picture>
      <source media={`(min-width: ${minWidth})`} sizes={sizes} srcSet={desktopSrcSet} />
      <source sizes={sizes} srcSet={mobileSrcSet} />
      {/* The desktop file is the fallback for browsers without <picture>, and keeps the
          aspect-ratio box correct before the chosen source lands. */}
      <img {...img} alt={alt} className={className} />
    </picture>
  );
}
