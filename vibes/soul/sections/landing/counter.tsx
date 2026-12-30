'use client';

import { useEffect, useRef, useState } from 'react';

export interface CounterStat {
  /** What is finally shown, e.g. "50,000+". */
  value: string;
  /** Two lines, split on "\n". */
  label: string;
  /** Number to count up to; 0 shows `value` at once (the "A+" rating). */
  target: number;
  suffix: string;
}

export const ASSEMBLED_STATS: CounterStat[] = [
  { value: '110+', label: 'Years Making\nKitchens Right', target: 110, suffix: '+' },
  { value: '50,000+', label: 'All-Plywood Cabinets,\nReady to Ship', target: 50000, suffix: '+' },
  { value: '5,000+', label: 'Happy Customer\nReviews', target: 5000, suffix: '+' },
  { value: '100K+', label: 'Kitchens\nDesigned', target: 100, suffix: 'K+' },
  { value: '6', label: 'Showrooms\nto Visit', target: 6, suffix: '' },
  { value: 'A+', label: 'BBB\nRating', target: 0, suffix: 'A+' },
];

const withCommas = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// One figure that counts up from 0 over 1.5 s the first time half of it is on screen.
function Stat({ stat }: { stat: CounterStat }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [shown, setShown] = useState(stat.value);

  useEffect(() => {
    const el = ref.current;

    if (!el || stat.target === 0) return;

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;

        observer.disconnect();

        const steps = 40;
        let current = 0;

        timer = window.setInterval(() => {
          current += stat.target / steps;

          if (current >= stat.target) {
            setShown(stat.value);
            window.clearInterval(timer);
          } else {
            setShown(withCommas(Math.ceil(current)) + stat.suffix);
          }
        }, 1500 / steps);
      },
      { threshold: 0.5 },
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [stat]);

  const [line1, line2] = stat.label.split('\n');

  return (
    <div className="ek-counter-item">
      <div className="ek-counter-content">
        <h2 className="ek-counter-value" ref={ref}>
          {shown}
        </h2>
        <p className="ek-counter-label">
          {line1}
          {line2 != null && (
            <>
              <br />
              {line2}
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export function LandingCounter({ stats = ASSEMBLED_STATS }: { stats?: CounterStat[] }) {
  return (
    <section className="ek-counter-section">
      <div className="container">
        <div className="ek-counter-grid">
          {stats.map((stat) => (
            <Stat key={stat.label} stat={stat} />
          ))}
        </div>
      </div>
    </section>
  );
}
