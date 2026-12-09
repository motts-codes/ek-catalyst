// Custom slab door / drawer front pricing, mirrored from EK's Amazon listing (B0HKJKDBRB,
// read 9 Dec 2026; base $20.26 confirmed by Arun). The price is additive: a base for 6" × 4", plus a width add-on by whole inch,
// a height add-on by whole inch, and a bore add-on. Sixteenth fractions, colour and door-vs-drawer
// change nothing. All amounts are in cents so sums stay exact.

export const CUSTOM_DOOR_BASE_CENTS = 2026;

export const WIDTH_MIN = 6;
export const WIDTH_MAX = 36;
export const HEIGHT_MIN = 4;
export const HEIGHT_MAX = 82;

// Anything shorter than 5 1/2" is a drawer front (Amazon: "under 5 1/2" tall must be slab drawer front").
export const DRAWER_ONLY_BELOW_HEIGHT = 5.5;

// Add-on by whole inch of width (6 is the base, nothing extra).
const WIDTH_ADD_ON_CENTS: Record<number, number> = {
  7: 100,
  8: 100,
  9: 150,
  10: 200,
  11: 200,
  12: 250,
  13: 300,
  14: 300,
  15: 400,
  16: 491,
  17: 491,
  18: 686,
  19: 894,
  20: 1130,
  21: 1380,
  22: 1647,
  23: 1939,
  24: 2258,
  25: 2592,
  26: 2953,
  27: 3342,
  28: 3744,
  29: 4175,
  30: 4633,
  31: 5119,
  32: 5633,
  33: 6186,
  34: 6769,
  35: 7381,
  36: 8019,
};

// Add-on by whole inch of height (4 is the base). From 47" it climbs exactly $5.00 an inch.
const HEIGHT_ADD_ON_CENTS: Record<number, number> = {
  5: 100,
  6: 100,
  7: 200,
  8: 200,
  9: 300,
  10: 300,
  11: 400,
  12: 531,
  13: 753,
  14: 989,
  15: 1239,
  16: 1503,
  17: 1767,
  18: 2045,
  19: 2337,
  20: 2639,
  21: 2944,
  22: 3264,
  23: 3583,
  24: 3917,
  25: 4264,
  26: 4611,
  27: 4972,
  28: 5333,
  29: 5708,
  30: 6097,
  31: 6486,
  32: 6889,
  33: 7292,
  34: 7708,
  35: 8125,
  36: 8555,
  37: 8986,
  38: 9430,
  39: 9875,
  40: 10322,
  41: 10780,
  42: 11239,
  43: 11711,
  44: 12183,
  45: 12669,
  46: 13155,
};
const HEIGHT_LINEAR_FROM = 47;
const HEIGHT_LINEAR_FROM_CENTS = 13655;
const HEIGHT_LINEAR_STEP_CENTS = 500;

export type DoorKind = 'door' | 'drawer';
export type BoreOption = 'none' | 'concealed' | 'with-hinges';

export const BORE_OPTIONS: Array<{ value: BoreOption; label: string; addOnCents: number }> = [
  { value: 'none', label: 'No bore', addOnCents: 0 },
  { value: 'concealed', label: 'Bore for concealed hinges', addOnCents: 2000 },
  { value: 'with-hinges', label: 'Bore with hinges included', addOnCents: 5000 },
];

export const CUSTOM_DOOR_COLORS = [
  'Classic White',
  'Black',
  'Came Beige',
  'Indigo Blue',
  'Grey-Beige Tossini Elm',
  'Vicenza Oak',
  'Light Vicenza Oak',
  'Alpine White',
  'White Frozen Wood',
  'Bolivar Wood Brown',
  'White Casella Oak',
  'Natural Casella Oak',
] as const;

export type CustomDoorColor = (typeof CUSTOM_DOOR_COLORS)[number];

export interface CustomDoorSpec {
  kind: DoorKind;
  color: CustomDoorColor;
  /** Width in sixteenths of an inch (6" = 96). */
  widthSixteenths: number;
  /** Height in sixteenths of an inch (4" = 64). */
  heightSixteenths: number;
  bore: BoreOption;
}

const isColor = (value: string): value is CustomDoorColor =>
  CUSTOM_DOOR_COLORS.some((color) => color === value);

const isBore = (value: string): value is BoreOption =>
  BORE_OPTIONS.some((option) => option.value === value);

function inRange(sixteenths: number, min: number, max: number): boolean {
  return Number.isInteger(sixteenths) && sixteenths >= min * 16 && sixteenths <= max * 16;
}

// Why a spec is not orderable, or null when it is. Shared by the form and the server action.
export function validateSpec(spec: CustomDoorSpec): string | null {
  if (!isColor(spec.color)) return 'Please pick a color.';
  if (!isBore(spec.bore)) return 'Please choose a bore option.';

  if (!inRange(spec.widthSixteenths, WIDTH_MIN, WIDTH_MAX)) {
    return `Width must be between ${WIDTH_MIN}" and ${WIDTH_MAX}".`;
  }

  if (!inRange(spec.heightSixteenths, HEIGHT_MIN, HEIGHT_MAX)) {
    return `Height must be between ${HEIGHT_MIN}" and ${HEIGHT_MAX}".`;
  }

  if (spec.kind === 'door' && spec.heightSixteenths < DRAWER_ONLY_BELOW_HEIGHT * 16) {
    return 'Anything under 5 1/2" tall is made as a drawer front. Please choose Flat drawer.';
  }

  return null;
}

function widthAddOnCents(sixteenths: number): number {
  return WIDTH_ADD_ON_CENTS[Math.floor(sixteenths / 16)] ?? 0;
}

function heightAddOnCents(sixteenths: number): number {
  const inches = Math.floor(sixteenths / 16);

  if (inches >= HEIGHT_LINEAR_FROM) {
    return HEIGHT_LINEAR_FROM_CENTS + (inches - HEIGHT_LINEAR_FROM) * HEIGHT_LINEAR_STEP_CENTS;
  }

  return HEIGHT_ADD_ON_CENTS[inches] ?? 0;
}

export function boreAddOnCents(bore: BoreOption): number {
  return BORE_OPTIONS.find((option) => option.value === bore)?.addOnCents ?? 0;
}

export interface PriceBreakdown {
  baseCents: number;
  widthCents: number;
  heightCents: number;
  boreCents: number;
  totalCents: number;
}

// The unit price for one door or drawer front. Call validateSpec first; this does not re-check.
export function priceFor(spec: CustomDoorSpec): PriceBreakdown {
  const baseCents = CUSTOM_DOOR_BASE_CENTS;
  const widthCents = widthAddOnCents(spec.widthSixteenths);
  const heightCents = heightAddOnCents(spec.heightSixteenths);
  const boreCents = boreAddOnCents(spec.bore);

  return {
    baseCents,
    widthCents,
    heightCents,
    boreCents,
    totalCents: baseCents + widthCents + heightCents + boreCents,
  };
}

// 197 sixteenths → '12 5/16"'. Whole inches stay plain ('12"').
export function formatInches(sixteenths: number): string {
  const whole = Math.floor(sixteenths / 16);
  let num = sixteenths % 16;

  if (num === 0) return `${whole}"`;

  let den = 16;

  while (num % 2 === 0) {
    num /= 2;
    den /= 2;
  }

  return `${whole} ${num}/${den}"`;
}

export const formatDollars = (cents: number): string =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
