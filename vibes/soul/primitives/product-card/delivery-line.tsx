import { clsx } from 'clsx';
import { LucideIcon, MessageSquareQuote, PencilRuler, Truck } from 'lucide-react';

import { PickupPackageIcon } from '@/vibes/soul/primitives/icons/pickup-package';
import { deliveryIconKind, type DeliveryIconKind } from '~/lib/delivery/delivery-message';

const LUCIDE: Record<Exclude<DeliveryIconKind, 'pickup'>, LucideIcon> = {
  custom: PencilRuler,
  quote: MessageSquareQuote,
  truck: Truck,
};

// The glyph for a delivery label, chosen from its wording (lib/delivery/delivery-message): pickup
// is the wireframe's hand-holding-a-package, shipped lines the truck, made-to-measure the
// pencil-and-ruler, a quote line the speech bubble. Size it with a className.
export function DeliveryIcon({ message, className }: { message: string; className?: string }) {
  const kind = deliveryIconKind(message);

  if (kind === 'pickup') return <PickupPackageIcon className={className} />;

  const Icon = LUCIDE[kind];

  return <Icon aria-hidden className={className} strokeWidth={1.5} />;
}

// Delivery/pickup line under the card price, icon in brand red.
export function DeliveryLine({ message }: { message?: string }) {
  if (message == null || message === '') return null;

  return (
    <span className="mt-1.5 flex items-center gap-1.5 text-xs text-foreground">
      <DeliveryIcon
        className={clsx('size-4 shrink-0 text-[var(--button-primary-background,#d90716)]')}
        message={message}
      />
      {message}
    </span>
  );
}
