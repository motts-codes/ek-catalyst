'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { clsx } from 'clsx';
import { X } from 'lucide-react';
import React from 'react';

interface Props {
  title: React.ReactNode;
  children: React.ReactNode;
}

function Content({ title, children }: Props) {
  return (
    <Dialog.Portal>
      {/* z-[100] like the mobile menu: the sticky header sits at z-40 and painted over the panel. */}
      <Dialog.Overlay className="fixed inset-0 z-[100] bg-foreground/50 @container">
        <Dialog.Content
          className={clsx(
            'fixed inset-y-0 right-0 flex w-96 max-w-full flex-col bg-background transition duration-500 [animation-timing-function:cubic-bezier(0.25,1,0,1)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right',
          )}
          forceMount
        >
          <div className="flex items-center justify-between gap-2 bg-background px-6 pb-4 pt-4 @md:px-8 @md:pt-7">
            <Dialog.Title asChild>
              <div className="text-2xl font-medium @lg:text-3xl">{title}</div>
            </Dialog.Title>
            <Dialog.Close asChild>
              {/* The same plain X as the mobile menu's close button (Arun, 4 Dec 2026). */}
              <button
                aria-label="Close"
                className="relative -mr-1.5 rounded-lg p-1.5 text-foreground ring-[var(--nav-focus,hsl(var(--primary)))] transition-[color,transform] duration-200 hover:text-[var(--button-primary-background,#d90716)] focus-visible:outline-0 focus-visible:ring-2 motion-safe:hover:scale-110"
                type="button"
              >
                <X size={22} strokeWidth={1.5} />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-6 pb-6 [scrollbar-color:hsl(var(--contrast-200))_transparent] [scrollbar-width:thin] @md:px-8 @md:pb-8 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-contrast-200 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Portal>
  );
}

const Root = Dialog.Root;
const Trigger = Dialog.Trigger;

export { Root, Trigger, Content };
