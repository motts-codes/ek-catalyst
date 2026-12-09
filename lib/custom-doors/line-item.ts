import { colorCodeFor } from './colors';
import { BORE_OPTIONS, type CustomDoorSpec, formatInches, priceFor } from './pricing';

export interface CustomDoorLineItem {
  name: string;
  sku: string;
  /** Unit price in dollars, as the Carts API wants it. */
  listPrice: number;
}

// The separator between the product name and its spec inside the cart line name. The cart page
// splits on it to show the spec as the subtitle.
export const LINE_NAME_SEPARATOR = ' · ';

const BORE_CODE: Record<CustomDoorSpec['bore'], string> = {
  none: 'N',
  concealed: 'C',
  'with-hinges': 'H',
};

// The cart line for one configured door: a name that carries the whole spec (the shop reads it
// straight off the order) and a SKU that encodes it too.
export function lineItemFor(spec: CustomDoorSpec): CustomDoorLineItem {
  const kind = spec.kind === 'door' ? 'door' : 'drawer front';
  const bore = BORE_OPTIONS.find((option) => option.value === spec.bore)?.label ?? 'No bore';
  const size = `${formatInches(spec.widthSixteenths)} W × ${formatInches(spec.heightSixteenths)} H`;

  return {
    name: [`Custom slab ${kind}`, size, spec.color, bore].join(LINE_NAME_SEPARATOR),
    sku: [
      'CSD',
      spec.kind === 'door' ? 'D' : 'F',
      `W${spec.widthSixteenths}`,
      `H${spec.heightSixteenths}`,
      colorCodeFor(spec.color),
      BORE_CODE[spec.bore],
    ].join('-'),
    listPrice: priceFor(spec).totalCents / 100,
  };
}
