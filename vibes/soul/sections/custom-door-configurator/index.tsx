'use client';

import { SubmissionResult } from '@conform-to/react';
import { clsx } from 'clsx';
import { Check, ChevronDown, Minus, Plus } from 'lucide-react';
import { useActionState, useMemo, useState } from 'react';

import { Button } from '@/vibes/soul/primitives/button';
import { Image } from '~/components/image';
import type { CustomDoorColorInfo } from '~/lib/custom-doors/colors';
import {
  BORE_OPTIONS,
  type BoreOption,
  type CustomDoorColor,
  type CustomDoorSpec,
  type DoorKind,
  formatDollars,
  formatInches,
  HEIGHT_MAX,
  HEIGHT_MIN,
  priceFor,
  validateSpec,
  WIDTH_MAX,
  WIDTH_MIN,
} from '~/lib/custom-doors/pricing';

interface State {
  lastResult: SubmissionResult | null;
  successMessage?: React.ReactNode;
}

type Action = (state: Awaited<State>, payload: FormData) => State | Promise<State>;

interface Props {
  colors: CustomDoorColorInfo[];
  /** A photo of a slab door, shown tall on the door card and cropped wide on the drawer card. */
  doorImage: { src: string; alt: string };
  action: Action;
  className?: string;
}

const RED = 'text-[var(--button-primary-background,#d90716)]';
const RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--button-primary-background,#d90716)] focus-visible:ring-offset-2';
// Native selects (best on phones) with the browser arrow hidden and our own chevron, so the arrow
// never crowds the right edge.
const SELECT = `h-11 w-full appearance-none rounded-xl border border-contrast-200 bg-white pl-3 pr-9 text-sm font-medium text-foreground ${RING}`;

const FRACTIONS = Array.from({ length: 16 }, (_, i) => i);
const WIDTHS = Array.from({ length: WIDTH_MAX - WIDTH_MIN + 1 }, (_, i) => WIDTH_MIN + i);
const HEIGHTS = Array.from({ length: HEIGHT_MAX - HEIGHT_MIN + 1 }, (_, i) => HEIGHT_MIN + i);

const fractionLabel = (sixteenth: number) =>
  sixteenth === 0 ? '0' : formatInches(sixteenth).trim();

// The door / drawer front configurator: four choices on the left, a live price and the add-to-cart
// button on the right. The price shown here is for the visitor's eyes; the server prices the spec
// again before it goes in the cart.
export function CustomDoorConfigurator({ colors, doorImage, action, className }: Props) {
  const [kind, setKind] = useState<DoorKind>('door');
  const [color, setColor] = useState<CustomDoorColor | ''>('');
  const [widthWhole, setWidthWhole] = useState(WIDTH_MIN);
  const [widthSixteenth, setWidthSixteenth] = useState(0);
  const [heightWhole, setHeightWhole] = useState(HEIGHT_MIN);
  const [heightSixteenth, setHeightSixteenth] = useState(0);
  const [bore, setBore] = useState<BoreOption>('none');
  const [quantity, setQuantity] = useState(1);
  const [state, formAction, pending] = useActionState(action, { lastResult: null });

  const spec = useMemo<CustomDoorSpec | null>(
    () =>
      color
        ? {
            kind,
            color,
            widthSixteenths: widthWhole * 16 + widthSixteenth,
            heightSixteenths: heightWhole * 16 + heightSixteenth,
            bore,
          }
        : null,
    [kind, color, widthWhole, widthSixteenth, heightWhole, heightSixteenth, bore],
  );
  const problem = spec ? validateSpec(spec) : 'Pick a color to see the price.';
  const breakdown = spec ? priceFor(spec) : null;
  const formErrors = Object.values(state.lastResult?.error ?? {})
    .flat()
    .filter((message): message is string => typeof message === 'string');

  return (
    <form
      action={formAction}
      className={clsx('grid gap-10 @3xl:grid-cols-[minmax(0,1fr)_20rem] @3xl:gap-14', className)}
    >
      <div className="space-y-12">
        <Step number={1} title="Door or drawer front">
          <input name="kind" type="hidden" value={kind} />
          <div className="grid grid-cols-2 gap-4 @xl:max-w-md" role="radiogroup">
            <KindCard
              image={doorImage}
              kind="door"
              label="Flat door"
              on={kind === 'door'}
              onPick={() => setKind('door')}
            />
            <KindCard
              image={doorImage}
              kind="drawer"
              label="Flat drawer front"
              on={kind === 'drawer'}
              onPick={() => setKind('drawer')}
            />
          </div>
          <p className="mt-3 text-sm text-contrast-500">
            Anything under 5 1/2" tall is made as a drawer front.
          </p>
        </Step>

        <Step number={2} title="Color">
          <input name="color" type="hidden" value={color} />
          <div
            aria-label="Color"
            className="grid grid-cols-3 gap-3 @md:grid-cols-4 @2xl:grid-cols-6"
            role="radiogroup"
          >
            {colors.map((item) => (
              <Swatch
                key={item.name}
                on={color === item.name}
                onPick={() => setColor(item.name)}
                {...item}
              />
            ))}
          </div>
        </Step>

        <Step number={3} title="Size">
          <div className="grid gap-6 @lg:grid-cols-2">
            <SizeField
              label="Width"
              max={WIDTH_MAX}
              min={WIDTH_MIN}
              name="width"
              onSixteenth={setWidthSixteenth}
              onWhole={setWidthWhole}
              sixteenth={widthSixteenth}
              whole={widthWhole}
              wholes={WIDTHS}
            />
            <SizeField
              label="Height"
              max={HEIGHT_MAX}
              min={HEIGHT_MIN}
              name="height"
              onSixteenth={setHeightSixteenth}
              onWhole={setHeightWhole}
              sixteenth={heightSixteenth}
              whole={heightWhole}
              wholes={HEIGHTS}
            />
          </div>
          <p className="mt-3 text-sm text-contrast-500">
            Measure the opening or the door you are replacing, to the nearest 1/16 inch. Width from{' '}
            {WIDTH_MIN}" to {WIDTH_MAX}", height from {HEIGHT_MIN}" to {HEIGHT_MAX}".
          </p>
        </Step>

        <Step number={4} title="Hinge bore">
          <div className="grid gap-3 @lg:grid-cols-3">
            {BORE_OPTIONS.map((option) => (
              <label
                className={clsx(
                  'grid cursor-pointer grid-cols-[1rem_1fr] gap-x-3 rounded-2xl border bg-white p-4 transition-colors',
                  bore === option.value
                    ? 'border-[var(--button-primary-background,#d90716)] shadow-[0_0_0_1px_var(--button-primary-background,#d90716)]'
                    : 'border-contrast-200 hover:border-[#fcb6bb]',
                )}
                htmlFor={`bore-${option.value}`}
                key={option.value}
              >
                <input
                  checked={bore === option.value}
                  className="row-span-2 mt-1 size-4 accent-[#d90716]"
                  id={`bore-${option.value}`}
                  name="bore"
                  onChange={() => setBore(option.value)}
                  type="radio"
                  value={option.value}
                />
                <span className="text-sm font-semibold">{option.label}</span>
                <span className={clsx('text-sm', option.addOnCents ? RED : 'text-contrast-500')}>
                  {option.addOnCents ? `+ ${formatDollars(option.addOnCents)}` : 'Included'}
                </span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-sm text-contrast-500">
            The bore is two 35 mm cups for European concealed hinges. It doesn't include the plastic
            screw inserts; new hinges usually come with them. Not sure which hinges you need? Email
            info@expresskitchens.com with a photo of your current hinge and we'll match it.
          </p>
        </Step>
      </div>

      <aside className="@3xl:sticky @3xl:top-28 @3xl:self-start">
        <div className="rounded-3xl border border-[#fcb6bb] bg-white p-6 shadow-[0_24px_48px_-28px_rgb(0_0_0/0.3)]">
          <p className="text-xs font-semibold uppercase tracking-wide text-contrast-500">
            Your door
          </p>
          <p className="mt-2 font-heading text-lg font-bold leading-tight">
            {kind === 'door' ? 'Flat slab door' : 'Flat slab drawer front'}
          </p>
          <p className="mt-1 text-sm text-contrast-500">
            {formatInches(widthWhole * 16 + widthSixteenth)} W ×{' '}
            {formatInches(heightWhole * 16 + heightSixteenth)} H{color ? `, ${color}` : ''}
          </p>

          {breakdown ? (
            <dl className="mt-5 space-y-1.5 border-t border-contrast-100 pt-5 text-sm">
              <Row label='Base (6" × 4")' value={formatDollars(breakdown.baseCents)} />
              <Row label="Width" value={formatDollars(breakdown.widthCents)} />
              <Row label="Height" value={formatDollars(breakdown.heightCents)} />
              <Row label="Hinge bore" value={formatDollars(breakdown.boreCents)} />
            </dl>
          ) : null}

          <div className="mt-5 flex items-end justify-between border-t border-contrast-100 pt-5">
            <span className="text-sm text-contrast-500">Each</span>
            <span className={clsx('font-heading text-3xl font-bold', RED)}>
              {breakdown ? formatDollars(breakdown.totalCents) : '—'}
            </span>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <label className="text-sm font-medium" htmlFor="custom-door-quantity">
              Quantity
            </label>
            <div className="flex items-center rounded-lg border border-contrast-200">
              <button
                aria-label="Decrease quantity"
                className={clsx('flex size-10 items-center justify-center', RING)}
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                type="button"
              >
                <Minus size={16} strokeWidth={1.5} />
              </button>
              <input
                className="w-10 border-x border-contrast-200 text-center text-sm font-medium [appearance:textfield] focus:outline-none"
                id="custom-door-quantity"
                max={50}
                min={1}
                name="quantity"
                onChange={(e) =>
                  setQuantity(Math.min(50, Math.max(1, Number(e.target.value) || 1)))
                }
                type="number"
                value={quantity}
              />
              <button
                aria-label="Increase quantity"
                className={clsx('flex size-10 items-center justify-center', RING)}
                disabled={quantity >= 50}
                onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                type="button"
              >
                <Plus size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {breakdown && quantity > 1 ? (
            <p className="mt-3 text-right text-sm text-contrast-500">
              {quantity} × {formatDollars(breakdown.totalCents)} ={' '}
              <strong className="text-foreground">
                {formatDollars(breakdown.totalCents * quantity)}
              </strong>
            </p>
          ) : null}

          <Button
            className="mt-6 w-full"
            disabled={problem != null}
            loading={pending}
            size="medium"
            type="submit"
          >
            Add to cart
          </Button>

          {problem ? (
            <p className="mt-3 text-sm text-contrast-500" role="status">
              {problem}
            </p>
          ) : null}
          {formErrors.length > 0 ? (
            <p className={clsx('mt-3 text-sm', RED)} role="alert">
              {formErrors.join(' ')}
            </p>
          ) : null}
          {state.successMessage && formErrors.length === 0 ? (
            <p className="mt-3 rounded-xl bg-[#fdf3f5] px-3 py-2 text-sm" role="status">
              {state.successMessage}
            </p>
          ) : null}

          <p className="mt-4 text-xs leading-relaxed text-contrast-500">
            Made to your measurements, so custom doors can't be returned. Check the size twice
            before you add it.
          </p>
        </div>
      </aside>
    </form>
  );
}

function Step({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-4 flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-full bg-[var(--button-primary-background,#d90716)] font-heading text-sm font-bold text-white">
          {number}
        </span>
        <span className="font-heading text-xl font-bold">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-contrast-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

// The slab photo, tall for a door and cropped to a wide band for a drawer front.
function KindCard({
  kind,
  label,
  image,
  on,
  onPick,
}: {
  kind: DoorKind;
  label: string;
  image: { src: string; alt: string };
  on: boolean;
  onPick: () => void;
}) {
  return (
    <button
      aria-checked={on}
      className={clsx(
        'flex flex-col items-center gap-3 rounded-2xl border bg-white p-4 transition-[border-color,box-shadow]',
        RING,
        on
          ? 'border-[var(--button-primary-background,#d90716)] shadow-[0_0_0_1px_var(--button-primary-background,#d90716)]'
          : 'border-contrast-200 hover:border-[#fcb6bb]',
      )}
      onClick={onPick}
      role="radio"
      type="button"
    >
      <span className="flex h-28 w-full items-center justify-center">
        <Image
          alt={image.alt}
          className={clsx(
            'rounded-sm object-cover shadow-[0_8px_16px_-10px_rgb(0_0_0/0.5)]',
            kind === 'door' ? 'h-28 w-16' : 'h-9 w-28',
          )}
          height={kind === 'door' ? 112 : 36}
          src={image.src}
          width={kind === 'door' ? 64 : 112}
        />
      </span>
      <span className={clsx('text-sm font-semibold', on ? RED : 'text-foreground')}>{label}</span>
    </button>
  );
}

function Swatch({
  name,
  swatch,
  hex,
  on,
  onPick,
}: CustomDoorColorInfo & { on: boolean; onPick: () => void }) {
  return (
    <button
      aria-checked={on}
      aria-label={name}
      className={clsx(
        'group relative flex w-full flex-col items-center gap-2 rounded-2xl border bg-white p-2 text-center transition-[border-color,box-shadow,transform]',
        RING,
        on
          ? 'border-[var(--button-primary-background,#d90716)] shadow-[0_0_0_1px_var(--button-primary-background,#d90716)]'
          : 'border-transparent shadow-[0_18px_36px_-28px_rgb(0_0_0/0.3)] hover:-translate-y-0.5 hover:border-[#fcb6bb]',
      )}
      onClick={onPick}
      role="radio"
      type="button"
    >
      <span
        className="aspect-square w-full rounded-xl border border-black/10 bg-cover bg-center"
        style={{ backgroundColor: hex, backgroundImage: `url(${swatch})` }}
      />
      <span
        className={clsx(
          'absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-[var(--button-primary-background,#d90716)] text-white transition-opacity',
          on ? 'opacity-100' : 'opacity-0',
        )}
      >
        <Check size={13} strokeWidth={3} />
      </span>
      <span className={clsx('text-xs font-semibold leading-tight', on ? RED : 'text-foreground')}>
        {name}
      </span>
    </button>
  );
}

function SizeField({
  label,
  name,
  wholes,
  min,
  max,
  whole,
  sixteenth,
  onWhole,
  onSixteenth,
}: {
  label: string;
  name: 'width' | 'height';
  wholes: number[];
  min: number;
  max: number;
  whole: number;
  sixteenth: number;
  onWhole: (value: number) => void;
  onSixteenth: (value: number) => void;
}) {
  return (
    <div>
      <span className="mb-2 block text-sm font-semibold">
        {label}{' '}
        <span className="font-normal text-contrast-500">
          ({min}" to {max}")
        </span>
      </span>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`${name}Whole`}>
          {label} in whole inches
        </label>
        <span className="relative inline-block w-24">
          <select
            className={SELECT}
            id={`${name}Whole`}
            name={`${name}Whole`}
            onChange={(e) => onWhole(Number(e.target.value))}
            value={whole}
          >
            {wholes.map((value) => (
              <option key={value} value={value}>
                {value}"
              </option>
            ))}
          </select>
          <SelectChevron />
        </span>
        <span className="text-contrast-400">+</span>
        <label className="sr-only" htmlFor={`${name}Sixteenth`}>
          {label} fraction of an inch
        </label>
        <span className="relative inline-block w-28">
          <select
            className={SELECT}
            id={`${name}Sixteenth`}
            name={`${name}Sixteenth`}
            onChange={(e) => onSixteenth(Number(e.target.value))}
            value={sixteenth}
          >
            {FRACTIONS.map((value) => (
              <option key={value} value={value}>
                {fractionLabel(value)}
              </option>
            ))}
          </select>
          <SelectChevron />
        </span>
      </div>
    </div>
  );
}

function SelectChevron() {
  return (
    <ChevronDown
      aria-hidden
      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-contrast-400"
      size={16}
      strokeWidth={2}
    />
  );
}
