import { z } from 'zod';

import { US_PHONE_PATTERN } from './phone';

export interface PasswordComplexitySettings {
  minimumNumbers?: number | null;
  minimumPasswordLength?: number | null;
  minimumSpecialCharacters?: number | null;
  requireLowerCase?: boolean | null;
  requireNumbers?: boolean | null;
  requireSpecialCharacters?: boolean | null;
  requireUpperCase?: boolean | null;
}

export type FormErrorTranslationMap = Record<
  string,
  Partial<
    Record<
      | z.ZodIssueCode
      | 'lowercase_required'
      | 'uppercase_required'
      | 'number_required'
      | 'special_character_required'
      | 'passwords_must_match',
      string
    >
  >
>;

interface FormField {
  name: string;
  label?: string;
  errors?: string[];
  required?: boolean;
  id?: string;
  placeholder?: string;
  /** Show this field only while another field has the given value (e.g. a choice that only
   *  applies to one showroom). Keep such a field optional: it is hidden, not removed. */
  showWhen?: { field: string; equals: string };
  /** A different label (and placeholder) while another field has the given value ("Closest
   *  designer" once the format is a video call); the first matching rule wins, else `label`. */
  labelWhen?: Array<{ field: string; equals: string; label: string; placeholder?: string }>;
  /** The "left empty" message, when the one worded from the label does not read well. */
  requiredMessage?: string;
}

type RadioField = {
  type: 'radio-group';
  options: Array<{ label: string; value: string }>;
  defaultValue?: string;
} & FormField;

type SelectField = {
  type: 'select';
  options: Array<{ label: string; value: string }>;
  defaultValue?: string;
  /** A pin before the value and each row (a list of showrooms). */
  icon?: 'map-pin';
  /**
   * Options come from the form's `optionLoaders[name]`, asked again whenever one of these fields
   * changes (a time slot that depends on the showroom and the day). `options` is then the list
   * shown before the first answer, usually empty.
   */
  optionsFrom?: string[];
} & FormField;

/**
 * Open appointment slots as a grid: one column per designer, one row per start time, each open
 * cell a radio. Picking a cell sets this field to the slot and `designerField` (a hidden field in
 * the same form) to the designer. Options always come from `optionLoaders[name]`, asked again
 * whenever one of `optionsFrom` changes; the loader answers `columns`.
 */
type SlotGridField = {
  type: 'slot-grid';
  optionsFrom: string[];
  designerField: string;
  defaultValue?: string;
} & FormField;

type CheckboxField = {
  type: 'checkbox';
  defaultValue?: string;
} & FormField;

type CheckboxGroupField = {
  type: 'checkbox-group';
  options: Array<{ label: string; value: string }>;
  defaultValue?: string[];
} & FormField;

type NumberInputField = {
  type: 'number';
  defaultValue?: string;
  min?: number;
  max?: number;
  step?: number;
  incrementLabel?: string;
  decrementLabel?: string;
} & FormField;

type TextInputField = {
  type: 'text';
  defaultValue?: string;
  pattern?: string;
  /** Shown when the value does not match `pattern` ("Please enter a valid 5-digit ZIP code"). */
  patternMessage?: string;
} & FormField;

type EmailInputField = {
  type: 'email';
  defaultValue?: string;
} & FormField;

// US phone number: formatted "(860) 247-1000" as you type; must have ten digits when filled.
type TelInputField = {
  type: 'tel';
  defaultValue?: string;
} & FormField;

type TextAreaField = {
  type: 'textarea';
  defaultValue?: string;
} & FormField;

/** Days a date field greys out: weekdays (0 = Sunday) and single days (`yyyy-mm-dd`). */
export interface ClosedDays {
  weekdays?: number[];
  dates?: string[];
}

type DateField = {
  type: 'date';
  /** `yyyy-mm-dd`. The field's value is always sent in this form, whatever the visitor's locale. */
  defaultValue?: string;
  /** `yyyy-mm-dd`, or `'today'` for the visitor's current date (worked out in their browser). */
  minDate?: string;
  maxDate?: string;
  /**
   * Days to grey out besides the bounds: always (`closedDays`), or by the value of another field
   * (`closedDaysBy`: the showroom's own closed weekdays and holidays once one is chosen, else the
   * days every showroom is closed).
   */
  closedDays?: ClosedDays;
  closedDaysBy?: { field: string; rules: Record<string, ClosedDays> };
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
    image: { src: string; alt: string };
    disabled?: boolean;
  }>;
} & FormField;

type PictureRadioField = {
  type: 'picture-radio-group';
  defaultValue?: string;
  /** Tiles per row from the small breakpoint up (two or three on phones). */
  columns?: 2 | 3 | 4 | 5;
  options: Array<{
    value: string;
    label: string;
    image?: { src: string; alt?: string };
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
  }>;
} & FormField;

type PasswordField = {
  type: 'password';
} & FormField;

type ConfirmPasswordField = {
  type: 'confirm-password';
} & FormField;

type HiddenInputField = {
  type: 'hidden';
  defaultValue?: string;
} & FormField;

export type Field =
  | TelInputField
  | RadioField
  | CheckboxField
  | CheckboxGroupField
  | NumberInputField
  | TextInputField
  | TextAreaField
  | DateField
  | SwatchRadioField
  | CardRadioField
  | PictureRadioField
  | ButtonRadioField
  | SelectField
  | SlotGridField
  | PasswordField
  | ConfirmPasswordField
  | EmailInputField
  | HiddenInputField;

export type FieldGroup<F> = F[];

export type SchemaRawShape = Record<
  string,
  | z.ZodString
  | z.ZodOptional<z.ZodString>
  | z.ZodNumber
  | z.ZodOptional<z.ZodNumber>
  | z.ZodArray<z.ZodString>
  | z.ZodOptional<z.ZodArray<z.ZodString>>
  | z.ZodLiteral<'true'>
  | z.ZodEnum<['true', 'false']>
  | z.ZodOptional<z.ZodEnum<['true', 'false']>>
>;

// eslint-disable-next-line complexity
export function getPasswordSchema(
  passwordComplexity?: PasswordComplexitySettings | null,
  errorTranslations?: FormErrorTranslationMap,
) {
  const minLength = passwordComplexity?.minimumPasswordLength ?? 8;
  const minNumbers = passwordComplexity?.minimumNumbers ?? 0;
  const minSpecialChars = passwordComplexity?.minimumSpecialCharacters ?? 0;
  const requireLowerCase = passwordComplexity?.requireLowerCase ?? false;
  const requireUpperCase = passwordComplexity?.requireUpperCase ?? false;
  const requireNumbers = passwordComplexity?.requireNumbers ?? true;
  const requireSpecialChars = passwordComplexity?.requireSpecialCharacters ?? true;

  let fieldSchema = z.string().trim();

  fieldSchema = fieldSchema.min(minLength);

  if (requireLowerCase) {
    fieldSchema = fieldSchema.regex(/[a-z]/, {
      message:
        errorTranslations?.password?.lowercase_required ?? 'Contain at least one lowercase letter',
    });
  }

  if (requireUpperCase) {
    fieldSchema = fieldSchema.regex(/[A-Z]/, {
      message:
        errorTranslations?.password?.uppercase_required ?? 'Contain at least one uppercase letter',
    });
  }

  if (requireNumbers && minNumbers > 0) {
    const numberRegex = new RegExp(`(.*[0-9]){${minNumbers},}`);

    fieldSchema = fieldSchema.regex(numberRegex, {
      message:
        errorTranslations?.password?.number_required ??
        (minNumbers === 1
          ? 'Contain at least one number'
          : `Contain at least ${minNumbers} numbers`),
    });
  } else if (requireNumbers) {
    fieldSchema = fieldSchema.regex(/[0-9]/, {
      message: errorTranslations?.password?.number_required ?? 'Contain at least one number',
    });
  }

  if (requireSpecialChars && minSpecialChars > 0) {
    const specialCharRegex = new RegExp(`(.*[^a-zA-Z0-9]){${minSpecialChars},}`);

    fieldSchema = fieldSchema.regex(specialCharRegex, {
      message:
        errorTranslations?.password?.special_character_required ??
        (minSpecialChars === 1
          ? 'Contain at least one special character'
          : `Contain at least ${minSpecialChars} special characters`),
    });
  } else if (requireSpecialChars) {
    fieldSchema = fieldSchema.regex(/[^a-zA-Z0-9]/, {
      message:
        errorTranslations?.password?.special_character_required ??
        'Contain at least one special character',
    });
  }

  return fieldSchema;
}

// Text is trimmed first, so spaces alone never count as an answer; a required field then needs
// at least one character (reported as "left empty", see the form's error map).
function getTextSchema(field: TextInputField | TextAreaField) {
  let fieldSchema = z.string().trim();

  if (field.required === true) fieldSchema = fieldSchema.min(1);

  if (field.type === 'text' && field.pattern != null) {
    fieldSchema = fieldSchema.regex(new RegExp(field.pattern), field.patternMessage);
  }

  return field.required === true ? fieldSchema : fieldSchema.optional();
}

function getFieldSchema(
  field: Field,
  passwordComplexity?: PasswordComplexitySettings | null,
  errorTranslations?: FormErrorTranslationMap,
) {
  let fieldSchema:
    | z.ZodString
    | z.ZodNumber
    | z.ZodLiteral<'true'>
    | z.ZodOptional<z.ZodString>
    | z.ZodOptional<z.ZodNumber>
    | z.ZodOptional<z.ZodLiteral<'true'>>
    | z.ZodArray<z.ZodString, 'atleastone' | 'many'>
    | z.ZodOptional<z.ZodArray<z.ZodString, 'atleastone' | 'many'>>
    | z.ZodOptional<z.ZodEnum<['true', 'false']>>;

  switch (field.type) {
    case 'number':
      fieldSchema = z.number();

      if (field.min != null) fieldSchema = fieldSchema.min(field.min, `Enter ${field.min} or more`);
      if (field.max != null) fieldSchema = fieldSchema.max(field.max, `Enter ${field.max} or less`);
      if (field.required !== true) fieldSchema = fieldSchema.optional();

      break;

    case 'text':
    case 'textarea':
      fieldSchema = getTextSchema(field);

      break;

    case 'password': {
      fieldSchema = getPasswordSchema(passwordComplexity, errorTranslations);

      if (field.required !== true) fieldSchema = fieldSchema.optional();

      break;
    }

    case 'email':
      fieldSchema = z.string().email().trim();

      if (field.required !== true) fieldSchema = fieldSchema.optional();

      break;

    case 'tel':
      // Ten digits, with or without the formatting the input applies ("(860) 247-1000").
      fieldSchema = z.string().trim().regex(US_PHONE_PATTERN, 'Enter a 10-digit US phone number');

      if (field.required !== true) fieldSchema = fieldSchema.optional();

      break;

    case 'checkbox-group':
      fieldSchema = z.string().array();

      if (field.required === true) {
        fieldSchema = fieldSchema.nonempty();
      } else {
        fieldSchema = fieldSchema.optional();
      }

      break;

    case 'checkbox':
      if (field.required === true) {
        fieldSchema = z.literal('true');
      } else {
        fieldSchema = z.enum(['true', 'false']).optional();
      }

      break;

    default:
      fieldSchema = z.string();

      if (field.required !== true) fieldSchema = fieldSchema.optional();
  }

  return fieldSchema;
}

export function schema(
  fields: Array<Field | FieldGroup<Field>>,
  passwordComplexity?: PasswordComplexitySettings | null,
  errorTranslations?: FormErrorTranslationMap,
) {
  const shape: SchemaRawShape = {};
  let passwordFieldName: string | undefined;
  let confirmPasswordFieldName: string | undefined;

  fields.forEach((field) => {
    if (Array.isArray(field)) {
      field.forEach((f) => {
        shape[f.name] = getFieldSchema(f, passwordComplexity, errorTranslations);

        if (f.type === 'password') passwordFieldName = f.name;
        if (f.type === 'confirm-password') confirmPasswordFieldName = f.name;
      });
    } else {
      shape[field.name] = getFieldSchema(field, passwordComplexity, errorTranslations);

      if (field.type === 'password') passwordFieldName = field.name;
      if (field.type === 'confirm-password') confirmPasswordFieldName = field.name;
    }
  });

  return z.object(shape).superRefine((data, ctx) => {
    if (
      passwordFieldName != null &&
      confirmPasswordFieldName != null &&
      data[passwordFieldName] !== data[confirmPasswordFieldName]
    ) {
      ctx.addIssue({
        code: 'custom',
        message: errorTranslations?.password?.passwords_must_match ?? 'The passwords do not match',
        path: [confirmPasswordFieldName],
      });
    }
  });
}
