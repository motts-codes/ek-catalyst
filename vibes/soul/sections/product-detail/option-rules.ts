// Pure helpers for the per-field rules a product's options can carry (`field.rule`): show a
// field only when another has a given value, require it while shown, and disable values while
// a measurement is below a limit.

import { Field, FieldCondition, FieldRule } from './schema';

// Current value of every option field, by field name.
export type OptionValues = Record<string, string | undefined>;

function conditionHolds(condition: FieldCondition, values: OptionValues): boolean {
  const value = values[condition.field];

  if (condition.valueIn?.includes(value ?? '') === false) return false;
  if (condition.valueNotIn?.includes(value ?? '') === true) return false;

  return true;
}

export function isShown(field: Field, values: OptionValues): boolean {
  return field.rule?.showWhen ? conditionHolds(field.rule.showWhen, values) : true;
}

// The field with its `required` flag as the rules see it right now: a hidden field is never
// required, a `requiredWhenShown` field is required while shown.
export function withRuleRequired(field: Field, values: OptionValues): Field {
  const rule: FieldRule | undefined = field.rule;

  if (!rule?.showWhen && rule?.requiredWhenShown !== true) return field;

  const shown = isShown(field, values);

  if (!shown) return { ...field, required: false };
  if (rule.requiredWhenShown === true) return { ...field, required: true };

  return field;
}

// Values the rules forbid right now (empty when the field has no such rule). The rule waits
// until the shopper has picked at least one of the measured options (`chosen` holds only
// what was picked; `values` adds the defaults): a default height must not grey out the door
// tile on a fresh page. The schema refuses the submit if the size is still too short then.
export function disabledValues(
  field: Field,
  chosen: OptionValues,
  values: OptionValues,
): Set<string> {
  const rule = field.rule?.disableValues;

  if (!rule || rule.whenSumOf.every((measure) => chosen[measure.field] == null)) return new Set();

  const total = rule.whenSumOf.reduce(
    (sum, measure) => sum + (measure.numbers[values[measure.field] ?? ''] ?? 0),
    0,
  );

  return total < rule.isBelow ? new Set(rule.values) : new Set();
}

// Fields with a list of choices (the ones a rule can disable values on).
type ChoiceField = Extract<Field, { options: Array<{ value: string; label: string }> }>;

export function hasChoices(field: Field): field is ChoiceField {
  return 'options' in field && Array.isArray(field.options);
}

// The field with the given values marked disabled. Fields whose options cannot carry a
// `disabled` flag (plain selects, radios) are returned as they are.
export function withDisabledValues(field: Field, disabled: Set<string>): Field {
  if (disabled.size === 0) return field;

  switch (field.type) {
    case 'picture-radio-group':
      return {
        ...field,
        options: field.options.map((o) => ({
          ...o,
          disabled: o.disabled || disabled.has(o.value),
        })),
      };

    case 'button-radio-group':
      return {
        ...field,
        options: field.options.map((o) => ({
          ...o,
          disabled: o.disabled || disabled.has(o.value),
        })),
      };

    case 'card-radio-group':
      return {
        ...field,
        options: field.options.map((o) => ({
          ...o,
          disabled: o.disabled || disabled.has(o.value),
        })),
      };

    case 'swatch-radio-group':
      return {
        ...field,
        options: field.options.map((o) => ({
          ...o,
          disabled: o.disabled || disabled.has(o.value),
        })),
      };

    default:
      return field;
  }
}
