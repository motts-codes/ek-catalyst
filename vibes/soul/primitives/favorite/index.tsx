import * as Toggle from '@radix-ui/react-toggle';

import { Heart } from '@/vibes/soul/primitives/favorite/heart';

export interface FavoriteProps {
  label?: string;
  checked?: boolean;
  setChecked?: (liked: boolean) => void;
}

/**
 * This component supports various CSS variables for theming. Here's a comprehensive list, along
 * with their default values:
 *
 * ```css
 * :root {
 *   --favorite-focus: hsl(var(--primary));
 *   --favorite-icon: hsl(var(--foreground));
 *   --favorite-on-background: #ffffff;
 *   --favorite-on-icon: var(--button-primary-background, #d90716);
 * }
 * ```
 */
// The disc's outline is the heart's own colour (border-current): dark heart, dark ring when
// unsaved; red heart, red ring once saved (Arun, 29 Nov 2026). White disc in both states.
export const Favorite = ({ checked = false, setChecked, label = 'Favorite' }: FavoriteProps) => {
  return (
    <Toggle.Root
      className="group relative flex h-[50px] w-[50px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-current text-[var(--favorite-icon,hsl(var(--foreground)))] ring-[var(--favorite-focus,hsl(var(--primary)))] transition-[colors,transform] duration-300 focus-within:outline-none focus-within:ring-2 data-[state=on]:bg-[var(--favorite-on-background,#ffffff)] data-[state=on]:text-[var(--favorite-on-icon,var(--button-primary-background,#d90716))]"
      onPressedChange={setChecked}
      pressed={checked}
    >
      <Heart filled={checked} title={label} />
    </Toggle.Root>
  );
};
