'use client';

import { Maximize2, Play } from 'lucide-react';
import { useRef, useState } from 'react';

import { Image } from '~/components/image';

export interface VideoTestimonial {
  kind: 'video';
  vimeoId: string;
  title: string;
  poster: { src: string; alt: string };
  /** "0:53" */
  duration?: string;
}

// A video testimonial in the reviews row: the poster with a red play mark, which swaps for the
// Vimeo player (autoplaying, do-not-track) in place when clicked. Nothing from Vimeo loads until
// then, so the row costs no third-party requests on its own. The expand button in the corner
// plays the video full screen (the player's own fullscreen control works too).
export function VimeoCard({ video, className }: { video: VideoTestimonial; className?: string }) {
  const [playing, setPlaying] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  const expand = () => {
    setPlaying(true);
    // Same click, so the browser allows it; the frame carries the player into fullscreen.
    void frame.current?.requestFullscreen().catch(() => undefined);
  };

  return (
    <div className={`relative h-full w-full bg-black ${className ?? ''}`} ref={frame}>
      {playing ? (
        <iframe
          allow="autoplay; fullscreen; picture-in-picture; clipboard-write"
          allowFullScreen
          className="h-full w-full bg-black"
          src={`https://player.vimeo.com/video/${video.vimeoId}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`}
          title={video.title}
        />
      ) : (
        <button
          aria-label={`Play video: ${video.title}`}
          className="group absolute inset-0 block h-full w-full text-left focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
          onClick={() => setPlaying(true)}
          type="button"
        >
          <Image
            alt={video.poster.alt}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            fill
            sizes="(min-width: 64rem) 30vw, (min-width: 36rem) 50vw, 90vw"
            src={video.poster.src}
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white bg-[var(--button-primary-background,#d90716)] text-white shadow-md transition-transform group-hover:scale-110">
              <Play aria-hidden className="ml-0.5" fill="currentColor" size={22} strokeWidth={2} />
            </span>
          </span>
          {video.duration != null && (
            <span className="absolute bottom-3 right-3 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">
              {video.duration}
            </span>
          )}
        </button>
      )}
      {!playing && (
        <button
          aria-label={`Play video full screen: ${video.title}`}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-[var(--button-primary-background,#d90716)] focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-white"
          onClick={expand}
          type="button"
        >
          <Maximize2 aria-hidden size={16} strokeWidth={2.25} />
        </button>
      )}
    </div>
  );
}
