// Rules between a product's options, keyed by display name and value label as typed in
// BigCommerce, which has no "show this modifier only when…" of its own. The options
// transformer resolves them to option / value ids and the PDP form applies them.

export interface OptionCondition {
  option: string;
  valueIn?: string[];
  valueNotIn?: string[];
}

export interface OptionRuleSpec {
  option: string;
  // Shown only while the condition holds. A hidden option that is required in BigCommerce
  // still submits its default value, so the cart add never fails on it.
  showWhen?: OptionCondition;
  // Required on the storefront while shown. Keep the option optional in BigCommerce so that
  // hidden means omitted.
  requiredWhenShown?: boolean;
  // Values that cannot be chosen while the summed measurements of other options (numbers
  // parsed from their value labels: `5"`, `7/16"`) are below a limit. The form switches a
  // disabled selection to the first allowed value and shows the note.
  disableValues?: { values: string[]; whenSumOf: string[]; isBelow: number; note: string };
}

export interface ProductOptionRules {
  rules: OptionRuleSpec[];
  // Red asterisk on every required field. Off by default: on a product whose options are all
  // pickers with a value the marks are noise; on a form with text boxes to fill in they tell
  // the shopper what Add to cart will insist on.
  requiredMarks?: boolean;
}

const BY_PRODUCT: Record<number, ProductOptionRules> = {
  // Custom cut-to-size doors (live product 75051, docs/CUSTOM-DOORS.md). EK's field list,
  // 11 Dec 2026.
  75051: {
    requiredMarks: true,
    rules: [
      {
        option: 'Bore for concealed hinges',
        showWhen: { option: 'Door or drawer front style', valueIn: ['Flat Door'] },
      },
      {
        option: 'Hinge side',
        showWhen: { option: 'Bore for concealed hinges', valueNotIn: ['No bore'] },
        requiredWhenShown: true,
      },
      {
        option: 'Door or drawer front style',
        disableValues: {
          values: ['Flat Door'],
          whenSumOf: ['Door height (inches)', 'Door height fraction'],
          isBelow: 5.5,
          note: 'Doors need a height of 5 1/2 in. or more. Shorter sizes are made as drawer fronts.',
        },
      },
    ],
  },
};

export function optionRulesFor(productId: number): ProductOptionRules | undefined {
  return BY_PRODUCT[productId];
}
