import 'server-only';

import type { Video } from '~/lib/pages/projects';
import { HOSTED_VIDEO_META, VIDEO_META } from '~/lib/pages/video-meta';
import { absoluteUrl, getSiteBaseUrl } from '~/lib/seo/canonical';
import { BUSINESS_NAME, isoDuration, webPageId } from '~/lib/seo/schema';

import { JsonLd } from './json-ld';

// A VideoObject per YouTube embed on the page, with the upload date and length read from YouTube
// (lib/pages/video-meta). A video without that record is left out rather than guessed at.
export async function VideoListSchema({ videos, path }: { videos: Video[]; path: string }) {
  const base = await getSiteBaseUrl();
  const nodes = videos.flatMap((video) => {
    const meta = video.youtubeId ? VIDEO_META[video.youtubeId] : undefined;

    if (!video.youtubeId || !meta) return [];

    return [
      {
        '@type': 'VideoObject',
        '@id': `${base}/#video-${video.youtubeId}`,
        name: video.title,
        description: meta.title.replace(/\s*\|\s*Express Kitchens.*$/, '') || video.title,
        thumbnailUrl: `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`,
        uploadDate: meta.uploadDate,
        duration: isoDuration(meta.seconds),
        embedUrl: `https://www.youtube.com/embed/${video.youtubeId}`,
        publisher: { '@type': 'Organization', name: BUSINESS_NAME },
        isPartOf: { '@id': webPageId(base, path) },
      },
    ];
  });

  if (nodes.length === 0) return null;

  return <JsonLd data={{ '@context': 'https://schema.org', '@graph': nodes }} />;
}

export interface HostedVideo {
  /** The mp4 path (self-hosted) or the player URL (Vimeo) — the key in HOSTED_VIDEO_META. */
  source: string;
  name: string;
  description: string;
  /** Poster path on this site. */
  poster: string;
}

// A VideoObject per self-hosted or Vimeo clip on the page (the home page's story, samples and
// testimonial videos). Self-hosted clips carry contentUrl, embeds carry embedUrl. A clip without
// a HOSTED_VIDEO_META record is left out rather than guessed at.
export async function HostedVideoSchema({ videos, path }: { videos: HostedVideo[]; path: string }) {
  const base = await getSiteBaseUrl();
  const nodes = videos.flatMap((video) => {
    const meta = HOSTED_VIDEO_META[video.source];

    if (!meta) return [];

    const hosted = video.source.startsWith('/');

    return [
      {
        '@type': 'VideoObject',
        '@id': `${absoluteUrl(base, path)}#video-${video.source.replace(/[^a-z0-9]+/gi, '-')}`,
        name: video.name,
        description: video.description,
        thumbnailUrl: absoluteUrl(base, video.poster),
        uploadDate: meta.uploadDate,
        duration: isoDuration(meta.seconds),
        ...(hosted ? { contentUrl: absoluteUrl(base, video.source) } : { embedUrl: video.source }),
        publisher: { '@type': 'Organization', name: BUSINESS_NAME },
        isPartOf: { '@id': webPageId(base, path) },
      },
    ];
  });

  if (nodes.length === 0) return null;

  return <JsonLd data={{ '@context': 'https://schema.org', '@graph': nodes }} />;
}
