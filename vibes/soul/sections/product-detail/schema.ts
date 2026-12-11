import { z } from 'zod';

// A rule between this field and others (lib/products/option-rules.ts, resolved to field names
// and option values by the options transformer). Applied by the PDP form.
export interface FieldCondition {
  field: string;
  valueIn?: string[];
  valueNotIn?: string[];
}

export interface FieldRule {
  showWhen?: FieldCondition;
  requiredWhenShown?: boolean;
  disableValues?: {
    values: string[];
    // Each measured field with the number its option values stand for ("5\"" -> 5).
    whenSumOf: Array<{ field: string; numbers: Record<string, number> }>;
    isBelow: number;
    note: string;
  };
}

interface FormField {
  name: string;
  label: string;
  errors?: string[];
  required?: boolean;
  persist?: boolean;
  rule?: FieldRule;
}

type RadioField = {
  type: 'radio-group';
  options: Array<{ label: string; value: string }>;
  defaultValue?: string;
} & FormField;

type SelectField = {
  type: 'select';
  // priceAdjustment: a preformatted add-on shown beside the label ("+$1.00"), Amazon style.
  options: Array<{ label: string; value: string; priceAdjustment?: string }>;
  defaultValue?: string;
} & FormField;

type CheckboxField = {
  type: 'checkbox';
  defaultValue?: string;
  checkedValue: string;
  uncheckedValue: string;
} & FormField;

type NumberInputField = {
  type: 'number';
  defaultValue?: string;
  min?: number;
  max?: number;
  incrementLabel?: string;
  decrementLabel?: string;
} & FormField;

type TextInputField = {
  type: 'text';
  defaultValue?: string;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
} & FormField;

type TextAreaField = {
  type: 'textarea';
  defaultValue?: string;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
} & FormField;

type DateField = {
  type: 'date';
  defaultValue?: string;
  pattern?: string;
} & FormField;

type SwatchRadioFieldOption =
  | {
      type: 'color';
      value: string;
      label: string;
      color: string;
      disabled?: boolean;
    }
  | {
      type: 'image';
      value: string;
      label: string;
      image: { src: string; alt: string };
      disabled?: boolean;
    };

type SwatchRadioField = {
  type: 'swatch-radio-group';
  defaultValue?: string;
  options: SwatchRadioFieldOption[];
  // Hover card per chip + large tile on touch devices (see SwatchRadioGroup).
  preview?: boolean;
} & FormField;

type CardRadioField = {
  type: 'card-radio-group';
  defaultValue?: string;
  options: Array<{
    value: string;
    label: string;
    /** A small line under the label (a part code). */
    note?: string;
    image?: { src: string; alt: string };
    disabled?: boolean;
  }>;
} & FormField;

// Picture tiles (image on top, name below) for a multiple-choice option whose values all have
// a picture in code (lib/products/option-value-images.ts); BigCommerce "rectangles" otherwise
// render as ButtonRadioField.
type PictureRadioField = {
  type: 'picture-radio-group';
  defaultValue?: string;
  options: Array<{
    value: string;
    label: string;
    image: { src: string; alt: string };
    disabled?: boolean;
  }>;
} & FormField;

type ButtonRadioField = {
  type: 'button-radio-group';
  defaultValue?: string;
  pattern?: string;
  options: Array<{
    value: string;
    label: string;
    disabled?: boolean;
    priceAdjustment?: string;
  }>;
} & FormField;

export type Field =
  | RadioField
  | CheckboxField
  | NumberInputField
  | TextInputField
  | TextAreaField
  | DateField
  | SwatchRadioField
  | CardRadioField
  | ButtonRadioField
  | PictureRadioField
  | SelectField;

export interface SchemaRawShape {
  [key: string]:
    z.ZodString | z.ZodOptional<z.ZodString> | z.ZodNumber | z.ZodOptional<z.ZodNumber>;
  id: z.ZodString;
  quantity: z.ZodNumber;
}

// Most of one product a single order may hold; the same ceiling as the cart's quantity box.
export const MAX_PER_ORDER = 999;

// The quantity cap the form enforces: the stock / purchase-limit cap when BigCommerce gives one,
// never more than MAX_PER_ORDER (most live products carry no tracked stock, and without a
// ceiling a typed 99999 went straight into the cart).
export function quantityCap(maxQuantity?: number): number {
  return Math.min(maxQuantity ?? MAX_PER_ORDER, MAX_PER_ORDER);
}

// The note shown when a typed quantity is pulled down to the cap. Names its field (site rule).
export function quantityCapMessage(cap: number, maxQuantity?: number): string {
  return maxQuantity != null && maxQuantity <= MAX_PER_ORDER
    ? `Quantity: only ${cap} available`
    : `Quantity: up to ${MAX_PER_ORDER} per order`;
}

export function schema(
  fields: Field[],
  minQuantity?: number,
  maxQuantity?: number,
): z.ZodEffects<z.ZodObject<SchemaRawShape>> {
  const min = minQuantity ?? 1;
  const cap = quantityCap(maxQuantity);
  const quantitySchema = z
    .number({ invalid_type_error: 'Quantity is required' })
    .min(min, { message: `Quantity must be at least ${min}` })
    .max(cap, { message: quantityCapMessage(cap, maxQuantity) });

  const shape: SchemaRawShape = {
    id: z.string(),
    quantity: quantitySchema,
  };

  fields.forEach((field) => {
    let fieldSchema: z.ZodString | z.ZodNumber;
    // Every message names its field (site rule); a required checkbox reads as a confirmation.
    const required_error =
      field.type === 'checkbox' ? `Please confirm: ${field.label}` : `${field.label} is required`;

    switch (field.type) {
      case 'number':
        fieldSchema = z.number({ required_error });

        if (field.min != null) fieldSchema = fieldSchema.min(field.min);
        if (field.max != null) fieldSchema = fieldSchema.max(field.max);

        shape[field.name] = fieldSchema;
        break;

      case 'text':
      case 'textarea':
        // BigCommerce would refuse the cart add past the limit, with a message of its own;
        // say it here, by field, first.
        fieldSchema = z.string({ required_error });
        if (field.minLength != null && field.minLength > 0) {
          fieldSchema = fieldSchema.min(field.minLength, {
            message: `${field.label}: at least ${field.minLength} characters`,
          });
        }
        if (field.maxLength != null) {
          fieldSchema = fieldSchema.max(field.maxLength, {
            message: `${field.label}: up to ${field.maxLength} characters`,
          });
        }

        shape[field.name] = fieldSchema;
        break;

      default:
        fieldSchema = z.string({ required_error });

        shape[field.name] = fieldSchema;
        break;
    }

    if (field.required !== true) shape[field.name] = fieldSchema.optional();
  });

  // A value a rule disables (a door under 5 1/2" tall) is refused on submit too: the tile is
  // only greyed out once the shopper has chosen the measurements, and defaults can leave the
  // form in that state.
  return z.object(shape).superRefine((data, ctx) => {
    fields.forEach((field) => {
      const rule = field.rule?.disableValues;
      const chosen = data[field.name];

      if (!rule || typeof chosen !== 'string' || !rule.values.includes(chosen)) return;

      const total = rule.whenSumOf.reduce((sum, measure) => {
        const value = data[measure.field];

        return sum + (typeof value === 'string' ? (measure.numbers[value] ?? 0) : 0);
      }, 0);

      if (total < rule.isBelow) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field.name], message: rule.note });
      }
    });
  });
}
