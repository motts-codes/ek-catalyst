'use client';

import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { clsx } from 'clsx';
import { Plus } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';

interface Item {
  title: string;
  /** The column's link list, rendered by the footer and passed in ready-made. */
  children: ReactNode;
}

// Phone layout for the footer's link columns: one full-width row per group, collapsed, with a
// "+" at the right that turns into an "×" when the group is open. Opening one closes the rest.
export function FooterMobileSections({ items, className }: { items: Item[]; className?: string }) {
  // Radix animates the first paint of an open item; mounting without the animation classes
  // avoids a flash on hydration.
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <AccordionPrimitive.Root
      className={clsx('divide-y divide-contrast-200 border-y border-contrast-200', className)}
      collapsible
      type="single"
    >
      {items.map((item, index) => (
        <AccordionPrimitive.Item key={index} value={String(index)}>
          <AccordionPrimitive.Header asChild>
            <h3 className="font-heading text-xl font-medium leading-tight">
              <AccordionPrimitive.Trigger className="group flex w-full items-center justify-between gap-4 rounded-lg py-4 text-start text-[var(--footer-section-title,hsl(var(--foreground)))] ring-[var(--footer-focus,hsl(var(--primary)))] focus-visible:outline-0 focus-visible:ring-2">
                {item.title}
                <Plus
                  aria-hidden
                  className="shrink-0 text-contrast-500 transition-[transform,color] duration-300 ease-smooth group-data-[state=open]:rotate-45 group-data-[state=open]:text-[var(--button-primary-background,#d90716)] motion-reduce:transition-none"
                  size={22}
                  strokeWidth={1.5}
                />
              </AccordionPrimitive.Trigger>
            </h3>
          </AccordionPrimitive.Header>
          <AccordionPrimitive.Content
            className={clsx(
              'overflow-hidden',
              isMounted && 'data-[state=closed]:animate-collapse data-[state=open]:animate-expand',
            )}
          >
            <div className="pb-4">{item.children}</div>
          </AccordionPrimitive.Content>
        </AccordionPrimitive.Item>
      ))}
    </AccordionPrimitive.Root>
  );
}
