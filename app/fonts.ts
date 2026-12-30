import { Open_Sans, Roboto_Mono } from 'next/font/google';
import localFont from 'next/font/local';

// Body font: Open Sans (Google Fonts)
export const openSans = Open_Sans({
  display: 'swap',
  subsets: ['latin'],
  variable: '--font-family-open-sans',
});

// Heading font: Gilroy (self-hosted, licensed — files in app/fonts/). Served as woff2 since 1 Dec
// 2026. Every weight listed here is preloaded on every page, so only the three the site sets
// are listed (bold for headings, semibold resolves to bold, medium and regular for a few labels);
// Light and Heavy stay in app/fonts/ unused since 14 Dec 2026.
export const gilroy = localFont({
  src: [
    { path: './fonts/Gilroy-Regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/Gilroy-Medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/Gilroy-Bold.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-family-gilroy',
});

// The ad landing pages (app/[locale]/(landing)) were designed with Gilroy Light, Heavy and
// extra-bold as well, so they get their own family with every weight; it is applied only in
// that layout, so the extra files are preloaded only there.
export const gilroyLanding = localFont({
  src: [
    { path: './fonts/Gilroy-Light.woff2', weight: '300', style: 'normal' },
    { path: './fonts/Gilroy-Regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/Gilroy-Medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/Gilroy-Bold.woff2', weight: '700', style: 'normal' },
    { path: './fonts/Gilroy-Heavy.woff2', weight: '900', style: 'normal' },
  ],
  display: 'swap',
  preload: false,
  variable: '--ek-primary-font',
});

export const robotoMono = Roboto_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-family-roboto-mono',
});

export const fonts = [openSans, gilroy, robotoMono];
