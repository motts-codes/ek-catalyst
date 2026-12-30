'use client';

import { useEffect, useRef, type VideoHTMLAttributes } from 'react';

interface Props extends Omit<VideoHTMLAttributes<HTMLVideoElement>, 'src'> {
  src: string;
  type?: string;
  /** Skip loading on narrow screens (the hero shows a still there instead). */
  minWidth?: number;
}

// A muted looping video that is only fetched once it comes within 200 px of the viewport, then
// played. Keeps the two landing-page clips (hero 0.7 MB, process arch 4.6 MB) off the critical
// path, as the Astro hero did with its own IntersectionObserver.
export function LazyVideo({ src, type = 'video/webm', minWidth = 0, ...props }: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;

    if (!video || window.innerWidth < minWidth) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;

        const source = document.createElement('source');

        source.src = src;
        source.type = type;
        video.appendChild(source);
        video.load();
        video.play().catch(() => undefined);
        observer.disconnect();
      },
      { rootMargin: '200px' },
    );

    observer.observe(video);

    return () => observer.disconnect();
  }, [src, type, minWidth]);

  return <video loop muted playsInline preload="none" ref={ref} {...props} />;
}
