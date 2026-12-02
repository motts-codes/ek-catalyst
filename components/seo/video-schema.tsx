import 'server-only';

import type { Video } from '~/lib/pages/projects';
import { VIDEO_META } from '~/lib/pages/video-meta';
import { getSiteBaseUrl } from '~/lib/seo/canonical';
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
