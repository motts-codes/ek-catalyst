import { clsx } from 'clsx';

import { ButtonLink } from '@/vibes/soul/primitives/button-link';

// The page-kit's action buttons, on their own so client components (the review spotlight) can use
// them without pulling the server-only parts of the kit (the breadcrumb schema) into the browser.

export interface PageAction {
  label: string;
  href: string;
  primary?: boolean;
  /** `outline`: thin black outline, solid black on hover (the site's secondary button). */
  style?: 'solid' | 'outline' | 'outline-red';
}

export const OUTLINE_BUTTON =
  'transition-colors [--button-ghost-background:white] [--button-ghost-background-hover:hsl(var(--foreground))] [--button-ghost-border:hsl(var(--foreground))] hover:[--button-ghost-text:white]';

// Brand-red outline and text, filling red on hover.
export const OUTLINE_RED_BUTTON =
  'transition-colors [--button-ghost-background:white] [--button-ghost-background-hover:var(--button-primary-background,#d90716)] [--button-ghost-border:var(--button-primary-background,#d90716)] [--button-ghost-text:var(--button-primary-background,#d90716)] hover:[--button-ghost-text:white]';

// The outline styles ride on the ghost variant with their own colours.
function outlineClass(action: PageAction): string | undefined {
  if (action.primary) return undefined;
  if (action.style === 'outline') return OUTLINE_BUTTON;
  if (action.style === 'outline-red') return OUTLINE_RED_BUTTON;

  return undefined;
}

function actionVariant(action: PageAction): 'primary' | 'secondary' | 'ghost' {
  if (action.primary) return 'primary';

  return action.style === 'outline' || action.style === 'outline-red' ? 'ghost' : 'secondary';
}

// Buttons inside the red box: black primary (the brand-red button would sit at 1.3:1 on the
// panel) and white-outline secondaries, as on the closing band.
const RED_BOX_PRIMARY_BUTTON =
  'border-foreground bg-foreground text-white after:!bg-white hover:!text-foreground focus-visible:ring-white focus-visible:ring-offset-[#9f3632] [&>span]:mix-blend-normal';
const RED_BOX_OUTLINE_BUTTON =
  'transition-colors [--button-ghost-background-hover:white] [--button-ghost-border:rgb(255_255_255/0.3)] [--button-ghost-text:white] hover:[--button-ghost-border:white] hover:[--button-ghost-text:#9f3632] focus-visible:ring-white focus-visible:ring-offset-[#9f3632]';

const redBoxClass = (action: PageAction) =>
  action.primary ? RED_BOX_PRIMARY_BUTTON : RED_BOX_OUTLINE_BUTTON;
const redBoxVariant = (action: PageAction): 'secondary' | 'ghost' =>
  action.primary ? 'secondary' : 'ghost';

export function Actions({
  actions,
  className,
  onRed = false,
}: {
  actions: PageAction[];
  className?: string;
  /** Inside a `RedBox`: black primary, white outlines. */
  onRed?: boolean;
}) {
  if (actions.length === 0) return null;

  return (
    <div className={clsx('flex flex-wrap gap-3', className)}>
      {actions.map((action) => (
        <ButtonLink
          className={onRed ? redBoxClass(action) : outlineClass(action)}
          href={action.href}
          key={action.label}
          shape="pill"
          size="small"
          variant={onRed ? redBoxVariant(action) : actionVariant(action)}
        >
          {action.label}
        </ButtonLink>
      ))}
    </div>
  );
}
