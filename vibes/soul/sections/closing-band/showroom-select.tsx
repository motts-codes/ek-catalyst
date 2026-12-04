'use client';

import { clsx } from 'clsx';
import { ChevronDown, MapPin } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/vibes/soul/primitives/button';
import { DropdownMenu } from '@/vibes/soul/primitives/dropdown-menu';

interface Props {
  label?: string;
  showrooms: Array<{ name: string; href: string }>;
  className?: string;
}

// "Visit a showroom ⌄" — the site's pill button opening a themed menu of showrooms (not the
// browser's own select): white panel, light-red row hover with the pin turning brand red, and
// the chevron flipping while open. Picking a row navigates to that showroom page. The trigger
// is the ghost variant dressed as a white pill (tertiary is the dark-red Buy Now button).
export function ShowroomSelect({ label = 'Visit a showroom', showrooms, className }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu
      align="center"
      className="w-60 rounded-xl p-1.5 ring-contrast-200 [--dropdown-menu-item-background-hover:#fdf3f5] [--dropdown-menu-item-text-hover:hsl(var(--foreground))] [--dropdown-menu-item-text:hsl(var(--foreground))] @4xl:w-60 @4xl:rounded-xl @4xl:p-1.5"
      items={showrooms.map((showroom) => ({
        action: showroom.href,
        className: 'group cursor-pointer px-2.5',
        label: (
          <span className="flex items-center gap-2.5">
            <MapPin
              aria-hidden
              className="shrink-0 text-contrast-400 transition-colors group-hover:text-[#9f3632] group-data-[highlighted]:text-[#9f3632]"
              size={15}
              strokeWidth={2}
            />
            {showroom.name}
          </span>
        ),
      }))}
      onOpenChange={setOpen}
      open={open}
      slideOffset={8}
    >
      <Button
        aria-label={label}
        className={clsx(
          '[--button-ghost-background-hover:#fdf3f5] [--button-ghost-background:white] [--button-ghost-border:hsl(var(--contrast-200))] [--button-ghost-text:hsl(var(--foreground))] hover:[--button-ghost-border:hsl(var(--contrast-300))] data-[state=open]:[--button-ghost-border:hsl(var(--foreground))]',
          className,
        )}
        shape="pill"
        size="small"
        variant="ghost"
      >
        <MapPin aria-hidden size={16} strokeWidth={2} />
        {label}
        <ChevronDown
          aria-hidden
          className={clsx('transition-transform duration-200', open && 'rotate-180')}
          size={14}
          strokeWidth={2.5}
        />
      </Button>
    </DropdownMenu>
  );
}
