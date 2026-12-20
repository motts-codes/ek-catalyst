'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { clsx } from 'clsx';
import { X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Select } from '@/vibes/soul/form/select';
import { slideFill } from '@/vibes/soul/lib/slide-fill';
import { ButtonLink } from '@/vibes/soul/primitives/button-link';
import { Modal } from '@/vibes/soul/primitives/modal';
import { Image } from '~/components/image';
import { type WallKitchen } from '~/lib/inspiration/gallery-wall-data';

interface Props {
  kitchens: WallKitchen[];
  /** The colour chips, in order. */
  colors: Array<{ value: string; label: string }>;
  className?: string;
}

interface Filters {
  style: string;
  color: string;
  line: string;
}

const ALL = '';

// A plain wall of kitchen photos with three filters (door style, colour, line). Each tile flips
// on hover or focus to the collection's door render; a click opens the details with a link to
// the collection. No motion beyond the flip (Arun, 20 Dec 2026).
export function KitchenWall({ kitchens, colors, className }: Props) {
  const [filters, setFilters] = useState<Filters>({ style: ALL, color: ALL, line: ALL });
  const [open, setOpen] = useState<WallKitchen | null>(null);
  // Which face the wall shows at rest: the kitchens, or every door render at once.
  const [face, setFace] = useState<'kitchen' | 'door'>('kitchen');

  const styles = useMemo(() => distinct(kitchens.map((k) => k.style)), [kitchens]);
  const lines = useMemo(() => distinct(kitchens.flatMap((k) => k.lines)), [kitchens]);
  const shown = kitchens.filter(
    (k) =>
      (filters.style === ALL || k.style === filters.style) &&
      (filters.color === ALL || k.colors.includes(filters.color)) &&
      (filters.line === ALL || k.lines.includes(filters.line)),
  );
  const colorChips = colors.filter((c) => kitchens.some((k) => k.colors.includes(c.value)));
  const set = (key: keyof Filters, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));
  const active = filters.style !== ALL || filters.color !== ALL || filters.line !== ALL;

  return (
    <section className={clsx('@container', className)}>
      <div className="mx-auto max-w-screen-2xl px-6 @xl:px-9 @4xl:px-14">
        {/* Narrow screens: the three filters as dropdowns in one row; wider: chip rows. */}
        <div className="grid grid-cols-3 gap-2 @2xl:hidden">
          <FilterSelect
            label="Style"
            onPick={(v) => set('style', v)}
            options={styles.map((o) => ({ label: o, value: o }))}
            value={filters.style}
          />
          <FilterSelect
            label="Color"
            onPick={(v) => set('color', v)}
            options={colorChips}
            value={filters.color}
          />
          <FilterSelect
            label="Line"
            onPick={(v) => set('line', v)}
            options={lines.map((o) => ({ label: o, value: o }))}
            value={filters.line}
          />
        </div>
        <div className="hidden flex-col gap-4 @2xl:flex">
          <ChipRow
            label="Door style"
            onPick={(v) => set('style', v)}
            options={styles}
            value={filters.style}
          />
          <ChipRow
            label="Color"
            onPick={(v) => set('color', v)}
            options={colorChips.map((c) => c.label)}
            toValue={(label) => colorChips.find((c) => c.label === label)?.value ?? label}
            value={colorChips.find((c) => c.value === filters.color)?.label ?? ALL}
          />
          <ChipRow
            label="Line"
            onPick={(v) => set('line', v)}
            options={lines}
            value={filters.line}
          />
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {/* The switch lines up with the "All" chips: same label-width spacer as the filter rows. */}
          <div className="flex items-center gap-2">
            <span aria-hidden className="hidden shrink-0 @2xl:mr-1 @2xl:block @2xl:w-20" />
            <FaceToggle onChange={setFace} value={face} />
          </div>
          <p aria-live="polite" className="text-sm text-contrast-500">
            {shown.length} {shown.length === 1 ? 'kitchen' : 'kitchens'}
            {active && (
              <>
                {' · '}
                <button
                  className="underline underline-offset-4 hover:text-foreground"
                  onClick={() => setFilters({ style: ALL, color: ALL, line: ALL })}
                  type="button"
                >
                  Clear filters
                </button>
              </>
            )}
          </p>
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-3 @2xl:grid-cols-3 @2xl:gap-5">
          {shown.map((kitchen) => (
            <li key={kitchen.id}>
              <Tile face={face} kitchen={kitchen} onOpen={() => setOpen(kitchen)} />
            </li>
          ))}
        </ul>
        {shown.length === 0 && (
          <p className="py-10 text-center text-contrast-500">
            No kitchens match those filters yet. Try fewer.
          </p>
        )}
      </div>
      <Details kitchen={open} onClose={() => setOpen(null)} />
    </section>
  );
}

const ALL_OPTION = '__all__';

// One filter as a dropdown (phones): "All" leads the list and clears the filter.
function FilterSelect({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: Array<{ label: string; value: string }>;
  value: string;
  onPick: (value: string) => void;
}) {
  if (options.length === 0) return null;

  return (
    <Select
      className="[&_button]:h-11 [&_button]:whitespace-nowrap [&_button]:pl-3 [&_button]:pr-2 [&_button]:text-sm"
      hideLabel
      label={label}
      name={label}
      onValueChange={(next) => onPick(next === ALL_OPTION ? ALL : next)}
      options={[{ label, value: ALL_OPTION }, ...options]}
      placeholder={label}
      value={value === ALL ? ALL_OPTION : value}
      variant="rectangle"
    />
  );
}

// "Kitchen | Door style": shows every tile's kitchen photo or every door render at once; hover
// still flips a tile to the other side.
function FaceToggle({
  value,
  onChange,
}: {
  value: 'kitchen' | 'door';
  onChange: (face: 'kitchen' | 'door') => void;
}) {
  const options: Array<{ value: 'kitchen' | 'door'; label: string }> = [
    { value: 'kitchen', label: 'Kitchen' },
    { value: 'door', label: 'Door style' },
  ];

  return (
    // A red thumb slides between the two equal halves on click; the resting half hovers light red.
    <div
      aria-label="Show"
      className="relative grid grid-cols-2 rounded-full border border-contrast-200 bg-white p-0.5 text-sm"
      role="group"
    >
      <span
        aria-hidden
        className={clsx(
          'absolute inset-y-0.5 left-0.5 w-[calc(50%-0.125rem)] rounded-full bg-[var(--button-primary-background,#d90716)] transition-transform duration-300 ease-smooth motion-reduce:transition-none',
          value === 'door' && 'translate-x-full',
        )}
      />
      {options.map((option) => (
        <button
          aria-pressed={value === option.value}
          className={clsx(
            'relative z-10 rounded-full px-4 py-1 text-center transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)]',
            value === option.value ? 'text-white' : 'text-foreground hover:bg-[#fdf3f5]',
          )}
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function distinct(values: Array<string | undefined>): string[] {
  return Array.from(new Set(values.filter((v): v is string => v != null && v !== ''))).sort();
}

function ChipRow({
  label,
  options,
  value,
  onPick,
  toValue = (v) => v,
}: {
  label: string;
  options: string[];
  value: string;
  onPick: (value: string) => void;
  toValue?: (option: string) => string;
}) {
  if (options.length === 0) return null;

  // "All" leads each row and is the selected chip until a value is picked.
  const chips = [{ label: 'All', value: ALL }, ...options.map((o) => ({ label: o, value: o }))];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 w-20 shrink-0 text-sm font-semibold text-[var(--button-primary-background,#d90716)]">
        {label}
      </span>
      {chips.map((option) => {
        const selected = value === option.value;

        return (
          <button
            aria-pressed={selected}
            // The house hover: black slides in from the left under white text.
            className={clsx(
              slideFill,
              'rounded-full border px-3.5 py-1.5 text-sm transition-colors after:rounded-full after:bg-foreground hover:border-foreground hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-1',
              selected
                ? 'border-foreground bg-foreground text-white'
                : 'border-contrast-200 bg-white text-foreground',
            )}
            key={option.label}
            onClick={() => onPick(option.value === ALL ? ALL : toValue(option.value))}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// The tile: the kitchen photo, flipping to the door render (with the name) on hover or focus.
// Without a door render the name simply appears over the photo.
function Tile({
  kitchen,
  face,
  onOpen,
}: {
  kitchen: WallKitchen;
  face: 'kitchen' | 'door';
  onOpen: () => void;
}) {
  return (
    <button
      aria-label={`${kitchen.name}: see details`}
      className="group relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#f3f2ee] text-left [perspective:1200px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-2 @2xl:rounded-2xl"
      onClick={onOpen}
      type="button"
    >
      <span
        className={clsx(
          'absolute inset-0 transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none',
          face === 'kitchen'
            ? 'group-hover:[transform:rotateY(180deg)] group-focus-visible:[transform:rotateY(180deg)]'
            : '[transform:rotateY(180deg)] group-hover:[transform:rotateY(0deg)] group-focus-visible:[transform:rotateY(0deg)]',
        )}
      >
        <span className="absolute inset-0 [backface-visibility:hidden]">
          <Image
            alt={kitchen.image.alt}
            className="object-cover"
            fill
            sizes="(min-width: 42rem) 33vw, 50vw"
            src={kitchen.image.src}
            unoptimized={kitchen.image.src.startsWith('http')}
          />
        </span>
        <span className="absolute inset-0 flex flex-col bg-[#f9f9f9] [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <span className="relative min-h-0 flex-1">
            {kitchen.door ? (
              <Image
                alt={kitchen.door.alt}
                className="object-contain p-3"
                fill
                sizes="(min-width: 42rem) 33vw, 50vw"
                src={kitchen.door.src}
                unoptimized={kitchen.door.src.startsWith('http')}
              />
            ) : (
              <Image
                alt={kitchen.image.alt}
                className="object-cover"
                fill
                sizes="(min-width: 42rem) 33vw, 50vw"
                src={kitchen.image.src}
                unoptimized={kitchen.image.src.startsWith('http')}
              />
            )}
          </span>
          <span className="border-t border-contrast-100 px-3 py-2">
            <span className="block truncate text-sm font-semibold text-foreground">
              {kitchen.name}
            </span>
            <span className="block truncate text-xs text-contrast-500">
              {[kitchen.style, kitchen.lines.join(' / ')].filter(Boolean).join(' · ')}
            </span>
          </span>
        </span>
      </span>
    </button>
  );
}

function Details({ kitchen, onClose }: { kitchen: WallKitchen | null; onClose: () => void }) {
  const facts: Array<[string, string | undefined]> = kitchen
    ? [
        ['Collection', kitchen.links.map((l) => l.collection).join(' / ')],
        ['Finish', kitchen.finish],
        ['Door style', kitchen.style],
        ['Construction', kitchen.construction],
        ['Line', kitchen.lines.join(' / ')],
      ]
    : [];
  const shown = facts.filter((f): f is [string, string] => typeof f[1] === 'string' && f[1] !== '');

  return (
    <Modal
      className="w-full max-w-5xl [&>div>div:last-child]:!m-0 [&>div>div:last-child]:!p-0"
      hideHeader
      isOpen={kitchen !== null}
      setOpen={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={kitchen ? `${kitchen.name} kitchen` : 'Kitchen'}
    >
      {kitchen ? (
        <div className="relative grid @3xl:grid-cols-[65fr_35fr]">
          <Dialog.Close asChild>
            <button
              aria-label="Close"
              className="group absolute right-3 top-3 z-10 flex size-10 items-center justify-center rounded-full bg-white/80 text-[var(--button-primary-background,#d90716)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)]"
              type="button"
            >
              <X aria-hidden size={24} strokeWidth={2.5} />
            </button>
          </Dialog.Close>
          <div className="relative aspect-[4/3] bg-[#f3f2ee] @3xl:aspect-auto @3xl:min-h-[30rem]">
            <Image
              alt={kitchen.image.alt}
              className="object-cover"
              fill
              sizes="(min-width: 56rem) 40rem, 100vw"
              src={kitchen.image.src}
              unoptimized={kitchen.image.src.startsWith('http')}
            />
          </div>
          <div className="flex flex-col p-6 @xl:p-8 @3xl:p-9">
            {kitchen.door && (
              <div className="relative mb-4 h-28 w-28 overflow-hidden rounded-xl border border-contrast-100 bg-white">
                <Image
                  alt={kitchen.door.alt}
                  className="object-contain p-2"
                  fill
                  sizes="7rem"
                  src={kitchen.door.src}
                  unoptimized={kitchen.door.src.startsWith('http')}
                />
              </div>
            )}
            <h2 className="font-heading text-2xl font-bold leading-tight">{kitchen.name}</h2>
            <dl className="mt-4 divide-y divide-contrast-100 border-y border-contrast-100 text-sm">
              {shown.map(([label, value]) => (
                <div className="flex items-baseline justify-between gap-3 py-1.5" key={label}>
                  <dt className="text-contrast-500">{label}</dt>
                  <dd className="text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            {/* One button per collection the photo stands for: "View Euro Max" and "View Euro
                Value" when two lines share the kitchen, else the single "View collection". */}
            <div className="mt-5 flex flex-wrap gap-3 @3xl:mt-auto @3xl:pt-5">
              {kitchen.links.length > 1 ? (
                kitchen.links.map((link) => (
                  <ButtonLink
                    href={link.href}
                    key={link.href}
                    shape="pill"
                    size="small"
                    variant="primary"
                  >
                    View {link.line}
                  </ButtonLink>
                ))
              ) : (
                <ButtonLink href={kitchen.href} shape="pill" size="small" variant="primary">
                  View collection
                </ButtonLink>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
