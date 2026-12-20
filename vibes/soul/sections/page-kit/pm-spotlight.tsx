'use client';

import { clsx } from 'clsx';
import { Quote } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';

import { StepsTimeline } from '@/vibes/soul/sections/page-kit/steps-timeline';
import { type ProjectManager } from '~/lib/pages/showrooms';

const ROTATE_MS = 6000;

// A showroom with two Project Managers: the copy beside the cards follows the active one. The
// first starts active (thin red outline); a click or keyboard pick switches; left alone, the
// spotlight moves on every six seconds, pausing while the pointer or focus is in the section and
// stopping for good once the visitor has chosen. Reduced-motion visitors get no rotation.
export function PmSpotlight({
  team,
  cards,
  showroomName,
  fallbackSteps,
}: {
  team: ProjectManager[];
  /** One card per Project Manager, in the same order as `team`. */
  cards: ReactNode[];
  /** Names the showroom in the stand-in intro of a Project Manager without one of their own. */
  showroomName: string;
  fallbackSteps: Array<{ title: string; description: string }>;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [chosen, setChosen] = useState(false);
  const rotates = team.length > 1 && !chosen && !paused;

  useEffect(() => {
    if (!rotates) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % team.length),
      ROTATE_MS,
    );

    return () => window.clearInterval(timer);
  }, [rotates, team.length]);

  const pm = team[active] ?? team[0];

  if (pm == null) return null;

  const firstName = pm.name.split(' ')[0] ?? pm.name;
  const intro =
    pm.intro ??
    `Hi, I'm ${firstName}. I'm a Project Manager and Design Consultant at our ${showroomName} showroom: I'll walk you through our kitchens, go through yours with you, and price it while you're here.`;
  const steps = pm.steps != null && pm.steps.length > 0 ? pm.steps : fallbackSteps;

  return (
    <div
      className={clsx(
        'grid gap-8 @3xl:items-stretch @3xl:gap-14',
        // On desktop the cards share the height of the copy beside them: the photo gives way.
        team.length > 1
          ? '@3xl:grid-cols-[1fr_1fr_1.2fr] @3xl:gap-8'
          : '@3xl:grid-cols-[1fr_1.4fr]',
      )}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onFocus={() => setPaused(true)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {cards.map((card, index) => {
        const member = team[index];

        if (member == null) return null;

        const isActive = index === active;

        return (
          <div
            className={clsx(
              'rounded-3xl transition-shadow duration-300',
              team.length > 1 &&
                isActive &&
                'shadow-[0_0_0_2px_white,0_0_0_4px_var(--button-primary-background,#d90716)]',
            )}
            key={member.name}
          >
            {team.length > 1 ? (
              // The card is the tab: clicking anywhere on it (short of its own links) spotlights
              // that Project Manager. The whole card stays a plain block for assistive tech; the
              // name heading announces who is active.
              <div
                aria-current={isActive ? 'true' : undefined}
                className="h-full cursor-pointer"
                onClick={() => {
                  setActive(index);
                  setChosen(true);
                }}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;

                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setActive(index);
                    setChosen(true);
                  }
                }}
                role="button"
                tabIndex={0}
              >
                {card}
              </div>
            ) : (
              card
            )}
          </div>
        );
      })}
      <div aria-live="polite" key={pm.name}>
        <p className="font-heading text-xl font-semibold leading-snug @xl:text-2xl">{intro}</p>
        {Boolean(pm.bio) && (
          <p className="mt-4 text-sm leading-relaxed text-contrast-500 @xl:text-base">{pm.bio}</p>
        )}
        {steps.length > 0 && <StepsTimeline className="mt-8" steps={steps} />}
        {Boolean(pm.offDuty) && (
          <figure className="mt-8 flex gap-3">
            <Quote
              aria-hidden
              className="mt-0.5 shrink-0 -scale-x-100 text-[var(--button-primary-background,#d90716)]"
              fill="currentColor"
              size={22}
              strokeWidth={0}
            />
            <blockquote className="font-heading text-base italic leading-relaxed text-foreground @xl:text-lg">
              {pm.offDuty}
            </blockquote>
          </figure>
        )}
      </div>
    </div>
  );
}
