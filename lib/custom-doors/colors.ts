import { CUSTOM_DOOR_COLORS, type CustomDoorColor } from './pricing';

// The 12 Amazon colours mapped to EK's Egger decor codes, whose board scans already live in
// public/images/cabinets/finishes/egger. Black and Alpine White exist in two textures on the master
// list (ST7/ST19 and ST9/ST19); the smoother one is used here until EK says otherwise.
const EGGER_CODE: Record<CustomDoorColor, { code: string; texture: string; hex: string }> = {
  'Classic White': { code: 'W960', texture: 'ST7', hex: '#f3f1ec' },
  Black: { code: 'U999', texture: 'ST7', hex: '#111111' },
  'Came Beige': { code: 'U216', texture: 'ST9', hex: '#f1e6d4' },
  'Indigo Blue': { code: 'U599', texture: 'ST9', hex: '#2a3140' },
  'Grey-Beige Tossini Elm': { code: 'H1210', texture: 'ST12', hex: '#9a8f82' },
  'Vicenza Oak': { code: 'H3157', texture: 'ST12', hex: '#c9a77a' },
  'Light Vicenza Oak': { code: 'H3165', texture: 'ST12', hex: '#d8bf9a' },
  'Alpine White': { code: 'W1100', texture: 'ST9', hex: '#f7f6f2' },
  'White Frozen Wood': { code: 'H1290', texture: 'ST19', hex: '#d9d5cf' },
  'Bolivar Wood Brown': { code: 'H3787', texture: 'ST19', hex: '#6b4a37' },
  'White Casella Oak': { code: 'H1384', texture: 'ST40', hex: '#e6dccb' },
  'Natural Casella Oak': { code: 'H1385', texture: 'ST40', hex: '#c69a66' },
};

export interface CustomDoorColorInfo {
  name: CustomDoorColor;
  /** Egger decor code, used in the SKU. */
  code: string;
  swatch: string;
  hex: string;
}

export const CUSTOM_DOOR_COLOR_INFO: CustomDoorColorInfo[] = CUSTOM_DOOR_COLORS.map((name) => {
  const { code, texture, hex } = EGGER_CODE[name];

  return {
    name,
    code,
    hex,
    swatch: `/images/cabinets/finishes/egger/${code.toLowerCase()}-${texture.toLowerCase()}.webp`,
  };
});

export const colorCodeFor = (name: CustomDoorColor): string => EGGER_CODE[name].code;
