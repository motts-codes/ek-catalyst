'use client';

import { useEffect, useRef, useState } from 'react';

// Landing-page thank-you: the visitor's name, a line of reassurance, confetti, and a redirect
// to `next` after 2.5 s. `next` must be a path on this site (anything else falls back).
export function LandingThankYou({ name, next }: { name: string; next: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [target] = useState(() => (/^\/(?!\/)/.test(next) ? next : '/cabinets/assembled-cabinets'));

  useEffect(() => {
    const timer = window.setTimeout(() => window.location.assign(target), 2500);
    const el = canvas.current;
    const ctx = el?.getContext('2d');

    if (!el || !ctx) return () => window.clearTimeout(timer);

    const size = () => {
      el.width = window.innerWidth;
      el.height = window.innerHeight;
    };

    size();
    window.addEventListener('resize', size);

    const width = () => el.width;
    const height = () => el.height;
    const colors = ['#ffffff', '#f8efde', '#ed1c24', '#ffd9dc', '#ffa6a6'];
    const pieces = Array.from({ length: 140 }, (_, i) => ({
      x: Math.random() * width(),
      y: Math.random() * -height(),
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      color: colors[i % colors.length] ?? '#ffffff',
      rot: Math.random() * Math.PI,
      vr: -0.15 + Math.random() * 0.3,
      vy: 2 + Math.random() * 3,
      vx: -1 + Math.random() * 2,
      sway: Math.random() * Math.PI,
    }));
    let running = true;
    const draw = () => {
      if (!running) return;

      ctx.clearRect(0, 0, width(), height());
      pieces.forEach((p) => {
        p.y += p.vy;
        p.sway += 0.05;
        p.x += p.vx + Math.sin(p.sway) * 0.8;
        p.rot += p.vr;
        if (p.y > height() + 20) {
          p.y = -20;
          p.x = Math.random() * width();
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      requestAnimationFrame(draw);
    };

    draw();

    const stop = window.setTimeout(() => {
      running = false;
    }, 2400);

    return () => {
      running = false;
      window.clearTimeout(timer);
      window.clearTimeout(stop);
      window.removeEventListener('resize', size);
    };
  }, [target]);

  return (
    <main className="ty-main">
      <canvas aria-hidden className="ty-confetti" ref={canvas} />
      <div className="ty-content">
        <img
          alt="Express Kitchens"
          className="ty-logo"
          height={66}
          src="/images/landing/consult/EK_logo_white.png"
          width={462}
        />
        <h1 className="ty-title">Thank you{name ? ` ${name}` : ''}.</h1>
        <p className="ty-sub">A member of our team will be in touch within a business day.</p>
        <p className="ty-redirect">Redirecting you now&hellip;</p>
      </div>
    </main>
  );
}
