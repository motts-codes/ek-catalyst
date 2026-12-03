import { Image } from '~/components/image';
import { Link } from '~/components/link';

export interface BrandGridItem {
  name: string;
  href: string;
  logo?: { src: string; alt: string; scale?: number };
}

// Each mark sits inside the same caps as the category "Shop by brand" tiles (78% of the tile's
// width, 42% of its height), so flat wordmarks span the width and square marks hold the height.
const LOGO_WIDTH = 78;
const LOGO_HEIGHT = 42;

// The /brands index: every brand as an equal logo tile linking to its brand page (the old site's
// brand grid). A brand with no logo on file shows its name set like a wordmark.
export function BrandGrid({ brands }: { brands: BrandGridItem[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 @md:grid-cols-3 @xl:grid-cols-4 @3xl:grid-cols-6 @3xl:gap-4">
      {brands.map((brand) => (
        <li key={brand.href}>
          <Link
            aria-label={brand.name}
            className="group flex aspect-[5/3] items-center justify-center rounded-2xl border border-[#fcb6bb] bg-white transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_24px_48px_-28px_rgb(0_0_0/0.3)] focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-primary"
            href={brand.href}
          >
            {brand.logo ? (
              <span
                className="relative block"
                style={{
                  width: `${LOGO_WIDTH * (brand.logo.scale ?? 1)}%`,
                  height: `${LOGO_HEIGHT * (brand.logo.scale ?? 1)}%`,
                }}
              >
                <Image
                  alt={brand.logo.alt}
                  className="object-contain transition-transform duration-500 ease-out group-hover:scale-105"
                  fill
                  sizes="(min-width: 64rem) 16vw, (min-width: 36rem) 25vw, 50vw"
                  src={brand.logo.src}
                  unoptimized
                />
              </span>
            ) : (
              <span className="px-3 text-center text-sm font-bold leading-tight tracking-tight transition-colors group-hover:text-[var(--button-primary-background,#d90716)]">
                {brand.name}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
