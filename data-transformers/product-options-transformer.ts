import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';
import { ResultOf } from 'gql.tada';
import { getTranslations } from 'next-intl/server';

import { Field, FieldRule } from '@/vibes/soul/sections/product-detail/schema';
import { ProductOptionsFragment } from '~/app/[locale]/(default)/product/[slug]/page-data';
import { finishSwatchFor, FinishSwatchMap } from '~/lib/cabinets/finish-swatches';
import { OptionRuleSpec } from '~/lib/products/option-rules';
import { OptionValueImages } from '~/lib/products/option-value-images';

// The live store names every cabinet add-on pick list "Modifiers" (BigCommerce's own word for
// the feature): inserts, organizers and tray dividers that fit the cabinet. Shoppers get the
// plain description; any other pick-list name is shown as entered.
const pickListLabel = (displayName: string) =>
  /^modifiers?$/i.test(displayName.trim()) ? 'Add an insert or organizer' : displayName;

// The live store's add-on names lead with the part code ("59610CR52 10\" High U-Shape Chrome Wire
// Tray Divider"). The card shows the description with the code as a small note beneath, so two
// lines are enough; a name without a leading code is shown as is.
// A dash between code and description ("5304520437 - SMART CHOICE 6 Ft … Cord") is dropped.
const splitPickListLabel = (label: string): { label: string; note?: string } => {
  const m = /^([A-Z0-9][A-Z0-9-]{2,}(?:\s\([A-Za-z ]+\))?)\s+(?:[-–]\s+)?(.{12,})$/.exec(
    label.trim(),
  );

  return m && /\d/.test(m[1] ?? '') && m[1] && m[2]
    ? { label: m[2], note: m[1] }
    : { label: label.trim() };
};

// An add-on whose linked product tracks stock and has none is shown but cannot be chosen (the
// cart would refuse it). Untracked add-ons and ones the API cannot resolve stay selectable.
const pickListUnavailable = (value: {
  autoAdjustInventory?: boolean;
  linkedProduct?: { inventory: { isInStock: boolean; isStockTracked: boolean } } | null;
}) => {
  const inventory = value.linkedProduct?.inventory;

  return inventory != null && inventory.isStockTracked && !inventory.isInStock;
};

// Preformatted price add-ons by option value id ("+$1.00"); values without one show plain labels.
export type OptionPriceLabels = ReadonlyMap<number, string>;

interface ChoiceValue {
  label: string;
  entityId: number;
  isDefault: boolean;
}

interface ChoiceOption {
  displayName: string;
  isRequired: boolean;
  entityId: number;
}

// Text choices with more values than this become a dropdown: a 24-width closet unit as pills
// is a wall of buttons, as a select it is one line. Swatches and picture tiles are not counted.
const MAX_PILL_VALUES = 7;

// A BigCommerce "rectangles" option: picture tiles when every value has a picture in the
// per-product map, text pills (with any price add-on) otherwise, a dropdown past
// MAX_PILL_VALUES.
const rectangleBoxesField = (
  option: ChoiceOption,
  values: ChoiceValue[],
  pictures: OptionValueImages[string] | null,
  priceAdjustment: (valueId: number) => string | undefined,
): Field => {
  const base = {
    persist: true,
    label: option.displayName,
    required: option.isRequired,
    name: option.entityId.toString(),
    defaultValue: values.find((value) => value.isDefault)?.entityId.toString(),
  };

  if (pictures) {
    return {
      ...base,
      type: 'picture-radio-group',
      options: values.map((value) => ({
        label: value.label,
        value: value.entityId.toString(),
        image: pictures[value.label] ?? { src: '', alt: '' },
      })),
    };
  }

  const options = values.map((value) => ({
    label: value.label,
    value: value.entityId.toString(),
    priceAdjustment: priceAdjustment(value.entityId),
  }));

  if (values.length > MAX_PILL_VALUES) return { ...base, type: 'select', options };

  return { ...base, type: 'button-radio-group', options };
};

// The number a measurement label stands for: `5"` -> 5, `7/16"` -> 0.4375, `0` -> 0.
function measurement(label: string): number {
  const text = label.replace(/["\s]/g, '');
  const fraction = /^(\d+)\/(\d+)$/.exec(text);

  if (fraction) return Number(fraction[1]) / Number(fraction[2]);

  const number = Number(text);

  return Number.isNaN(number) ? 0 : number;
}

// Resolve the per-product rules (display names, value labels) to the fields' names and option
// values, and attach each to its field. A rule naming an option the product no longer has is
// dropped; a value label that no longer matches resolves to nothing, which keeps the rule inert.
function attachRules(fields: Field[], rules: OptionRuleSpec[]): Field[] {
  if (rules.length === 0) return fields;

  const byLabel = new Map(fields.map((field) => [field.label, field]));
  const valueIds = (optionName: string, labels: string[] | undefined) => {
    const field = byLabel.get(optionName);

    if (!field || !('options' in field) || labels == null) return undefined;

    return field.options
      .filter((option) => labels.includes(option.label))
      .map((option) => option.value);
  };
  const condition = (spec: OptionRuleSpec['showWhen']) => {
    const field = spec && byLabel.get(spec.option);

    if (!spec || !field) return undefined;

    return {
      field: field.name,
      valueIn: valueIds(spec.option, spec.valueIn),
      valueNotIn: valueIds(spec.option, spec.valueNotIn),
    };
  };
  const measures = (optionNames: string[]) =>
    optionNames.flatMap((optionName) => {
      const field = byLabel.get(optionName);

      if (!field || !('options' in field)) return [];

      const numbers: Record<string, number> = {};

      field.options.forEach((option) => {
        numbers[option.value] = measurement(option.label);
      });

      return [{ field: field.name, numbers }];
    });

  const ruleFor = new Map<string, FieldRule>();

  rules.forEach((spec) => {
    const field = byLabel.get(spec.option);

    if (!field) return;

    const rule: FieldRule = { ...ruleFor.get(field.name) };

    if (spec.showWhen) rule.showWhen = condition(spec.showWhen);
    if (spec.requiredWhenShown) rule.requiredWhenShown = true;

    if (spec.disableValues) {
      rule.disableValues = {
        values: valueIds(spec.option, spec.disableValues.values) ?? [],
        whenSumOf: measures(spec.disableValues.whenSumOf),
        isBelow: spec.disableValues.isBelow,
        note: spec.disableValues.note,
      };
    }

    ruleFor.set(field.name, rule);
  });

  return fields.map((field) => {
    const rule = ruleFor.get(field.name);

    return rule ? { ...field, rule } : field;
  });
}

// A free-text modifier (single or multi-line) with its length limits, which the form
// enforces by field before BigCommerce would at the cart add.
function textField(
  option: {
    entityId: number;
    displayName: string;
    isRequired: boolean;
    defaultText: string | null;
    minLength: number | null;
    maxLength: number | null;
  },
  type: 'text' | 'textarea',
): Field {
  return {
    persist: false,
    type,
    label: option.displayName,
    required: option.isRequired,
    name: option.entityId.toString(),
    defaultValue: option.defaultText ?? undefined,
    minLength: option.minLength ?? undefined,
    maxLength: option.maxLength ?? undefined,
  };
}

export const productOptionsTransformer = async (
  productOptions: ResultOf<typeof ProductOptionsFragment>['productOptions'],
  priceLabels: OptionPriceLabels = new Map(),
  valueImages: OptionValueImages = {},
  // Swatch chips get a hover card and a large touch tile (on for every PDP, cabinets included).
  swatchPreview = false,
  // Show / require / disable rules between this product's options (lib/products/option-rules).
  rules: OptionRuleSpec[] = [],
  // Master-list swatch photos by colour name, for values BigCommerce holds only a hex for.
  finishSwatches?: FinishSwatchMap,
): Promise<Field[]> => {
  const t = await getTranslations('Product.ProductDetails');
  const priceAdjustment = (valueId: number) => priceLabels.get(valueId);
  // Pictures for a rectangles option's values, only when every value has one.
  const picturesFor = (optionName: string, labels: string[]) => {
    const images = valueImages[optionName];

    if (!images || labels.some((label) => images[label] == null)) return null;

    return images;
  };

  const fields = removeEdgesAndNodes(productOptions)
    .map<Field | null>((option) => {
      if (option.__typename === 'MultipleChoiceOption') {
        const values = removeEdgesAndNodes(option.values);

        switch (option.displayStyle) {
          case 'Swatch': {
            return {
              persist: true,
              type: 'swatch-radio-group',
              preview: swatchPreview,
              label: option.displayName,
              required: option.isRequired,
              name: option.entityId.toString(),
              defaultValue: values.find((value) => value.isDefault)?.entityId.toString(),
              options: values
                .filter(
                  (value) => '__typename' in value && value.__typename === 'SwatchOptionValue',
                )
                .map((value) => {
                  const image =
                    value.imageUrl ?? finishSwatchFor(finishSwatches, value.label)?.image;

                  if (image) {
                    return {
                      type: 'image',
                      label: value.label,
                      value: value.entityId.toString(),
                      image: { src: image, alt: value.label },
                    };
                  }

                  return {
                    type: 'color',
                    label: value.label,
                    value: value.entityId.toString(),
                    color: value.hexColors[0] ?? '',
                  };
                }),
            };
          }

          case 'RectangleBoxes':
            return rectangleBoxesField(
              option,
              values,
              picturesFor(
                option.displayName,
                values.map((value) => value.label),
              ),
              priceAdjustment,
            );

          case 'RadioButtons': {
            return {
              persist: true,
              type: values.length > MAX_PILL_VALUES ? 'select' : 'radio-group',
              label: option.displayName,
              required: option.isRequired,
              name: option.entityId.toString(),
              defaultValue: values.find((value) => value.isDefault)?.entityId.toString(),
              options: values.map((value) => ({
                label: value.label,
                value: value.entityId.toString(),
              })),
            };
          }

          case 'DropdownList': {
            return {
              persist: true,
              type: 'select',
              label: option.displayName,
              required: option.isRequired,
              name: option.entityId.toString(),
              defaultValue: values.find((value) => value.isDefault)?.entityId.toString(),
              options: values.map((value) => ({
                label: value.label,
                value: value.entityId.toString(),
                priceAdjustment: priceAdjustment(value.entityId),
              })),
            };
          }

          case 'ProductPickList': {
            return {
              persist: true,
              type: 'card-radio-group',
              label: pickListLabel(option.displayName),
              required: option.isRequired,
              name: option.entityId.toString(),
              defaultValue: values.find((value) => value.isDefault)?.entityId.toString(),
              options: values
                .filter(
                  (value) =>
                    '__typename' in value && value.__typename === 'ProductPickListOptionValue',
                )
                .map((value) => ({
                  ...splitPickListLabel(value.label),
                  value: value.entityId.toString(),
                  disabled: pickListUnavailable(value),
                })),
            };
          }

          case 'ProductPickListWithImages': {
            return {
              persist: true,
              type: 'card-radio-group',
              label: pickListLabel(option.displayName),
              required: option.isRequired,
              name: option.entityId.toString(),
              defaultValue: values.find((value) => value.isDefault)?.entityId.toString(),
              options: values
                .filter(
                  (value) =>
                    '__typename' in value && value.__typename === 'ProductPickListOptionValue',
                )
                .map((value) => ({
                  ...splitPickListLabel(value.label),
                  value: value.entityId.toString(),
                  disabled: pickListUnavailable(value),
                  image: {
                    src: value.defaultImage?.url ?? '',
                    alt: value.defaultImage?.altText ?? '',
                  },
                })),
            };
          }

          default:
            return null;
        }
      }

      if (option.__typename === 'CheckboxOption') {
        return {
          persist: true,
          type: 'checkbox',
          label: option.displayName,
          required: option.isRequired,
          name: option.entityId.toString(),
          defaultValue: option.checkedByDefault.toString(),
          uncheckedValue: option.uncheckedOptionValueEntityId.toString(),
          checkedValue: option.checkedOptionValueEntityId.toString(),
        };
      }

      if (option.__typename === 'NumberFieldOption') {
        return {
          persist: false,
          type: 'number',
          label: option.displayName,
          required: option.isRequired,
          name: option.entityId.toString(),
          defaultValue: option.defaultNumber?.toString(),
          min: option.lowest ?? undefined,
          max: option.highest ?? undefined,
          incrementLabel: t('increaseNumber'),
          decrementLabel: t('decreaseNumber'),
          // TODO: should we take into account other properties from API like isIntegerOnly, limitNumberBy?
          // https://developer.bigcommerce.com/graphql-storefront/reference#definition-LimitInputBy
        };
      }

      if (option.__typename === 'MultiLineTextFieldOption') return textField(option, 'textarea');

      if (option.__typename === 'TextFieldOption') return textField(option, 'text');

      if (option.__typename === 'DateFieldOption') {
        return {
          persist: false,
          type: 'date',
          label: option.displayName,
          required: option.isRequired,
          name: option.entityId.toString(),
          defaultValue: option.defaultDate ?? undefined,
        };
      }

      return null;
    })
    .filter((field) => field !== null);

  return attachRules(fields, rules);
};
