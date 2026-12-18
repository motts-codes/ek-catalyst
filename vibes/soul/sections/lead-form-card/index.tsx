import { clsx } from 'clsx';
import { type ReactNode } from 'react';

import {
  DynamicForm,
  type DynamicFormAction,
  type FormStep,
  type OptionsLoader,
} from '@/vibes/soul/form/dynamic-form';
import { type Field } from '@/vibes/soul/form/dynamic-form/schema';
import { StarCheck } from '@/vibes/soul/primitives/icons/star-check';
import { homeHeadingClassName } from '@/vibes/soul/sections/home-section';
import { Image } from '~/components/image';

interface Props<F extends Field> {
  /** Anchor id for in-page jump links. */
  id?: string;
  kicker?: string;
  /** The kicker is the page's h1 (the card opens the page); the title becomes a plain line. */
  kickerIsHeading?: boolean;
  title: string;
  /** One short line under the title. */
  description?: string;
  /** Short promises under the description, each with a red star-check ("No deposit"). */
  points?: string[];
  /** A small brand-red line under the description (the commercial form's five-state footprint). */
  note?: string;
  action: DynamicFormAction<F>;
  /** Fields, or rows of fields rendered side by side. */
  fields: Array<F | F[]>;
  submitLabel?: string;
  /**
   * Photo for the left half of the card. Without one the form sits centred on its own. `contain`
   * shows the whole picture on white (a studio shot) instead of cropping it to the column.
   */
  image?: { src: string; alt: string; fit?: 'cover' | 'contain' };
  /** Photo : form column split; `40/60` gives a long form the wider column so it runs shorter. */
  imageSplit?: '50/50' | '40/60';
  /** The card opens the page (no hero above): its photo loads eagerly with high priority. */
  imagePriority?: boolean;
  /** Small print under the button; defaults to the privacy line. */
  fine?: ReactNode;
  /** Split the form into steps (see DynamicForm). */
  steps?: FormStep[];
  /** Fields whose default came from the link the visitor arrived by (see DynamicForm). */
  linkedDefaults?: string[];
  /**
   * `tight` trims the space above the card (when a hero sits directly above it); `snug` leaves a
   * little (when only the breadcrumbs sit above it).
   */
  spacing?: 'default' | 'tight' | 'snug';
  /** Live option lists by field name, for selects with `optionsFrom` (see DynamicForm). */
  optionLoaders?: Record<string, OptionsLoader>;
}

// The customer-form template (every lead form except the estimator): one rounded white card,
// photo inset on the left when there is one, the form on the right with a left-aligned heading,
// paired fields on one row and compact inputs. From the client's reference (a login card).
export function LeadFormCard<F extends Field>({
  id,
  kicker,
  kickerIsHeading = false,
  title,
  description,
  points = [],
  note,
  action,
  fields,
  submitLabel = 'Send',
  image,
  imageSplit = '50/50',
  imagePriority = false,
  fine = 'Your details stay with us. No spam, ever.',
  steps,
  linkedDefaults,
  spacing = 'default',
  optionLoaders,
}: Props<F>) {
  const KickerTag = kickerIsHeading ? 'h1' : 'p';
  const TitleTag = kickerIsHeading ? 'p' : 'h2';

  return (
    <section className="scroll-mt-24 @container" id={id}>
      <div
        className={clsx(
          'mx-auto max-w-screen-2xl px-6 pb-14 @xl:px-9 @xl:pb-16 @4xl:px-14 @4xl:pb-20',
          {
            default: 'pt-14 @xl:pt-16 @4xl:pt-20',
            tight: 'pt-2 @xl:pt-4',
            snug: 'pt-5 @xl:pt-6',
          }[spacing],
        )}
      >
        <div
          className={clsx(
            'grid overflow-hidden rounded-[2rem] border border-[#fcb6bb] bg-white shadow-[0_24px_60px_-40px_rgb(0_0_0/0.25)]',
            image != null &&
              (imageSplit === '40/60' ? '@3xl:grid-cols-[2fr_3fr]' : '@3xl:grid-cols-2'),
          )}
        >
          {image != null && (
            <div className="relative hidden p-4 @3xl:block @4xl:p-5">
              <div
                className={clsx(
                  'relative h-full min-h-[560px] overflow-hidden rounded-[1.5rem]',
                  image.fit === 'contain' ? 'bg-white' : 'bg-contrast-100',
                )}
              >
                <Image
                  alt={image.alt}
                  className={image.fit === 'contain' ? 'object-contain' : 'object-cover'}
                  fetchPriority={imagePriority ? 'high' : undefined}
                  fill
                  preload={imagePriority}
                  sizes={
                    imageSplit === '40/60'
                      ? '(min-width: 64rem) 40vw, 100vw'
                      : '(min-width: 64rem) 50vw, 100vw'
                  }
                  src={image.src}
                />
              </div>
            </div>
          )}
          <div className="flex items-center px-6 py-10 @xl:px-10 @3xl:py-14 @4xl:px-16">
            <div
              className={clsx(
                'group/card w-full',
                image == null && 'mx-auto max-w-2xl',
                image != null && (imageSplit === '40/60' ? 'mx-auto max-w-xl' : 'mx-auto max-w-lg'),
              )}
            >
              {Boolean(kicker) && (
                <KickerTag className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--button-primary-background,#d90716)]">
                  {kicker}
                </KickerTag>
              )}
              <TitleTag className={homeHeadingClassName}>{title}</TitleTag>
              {Boolean(description) && (
                <p className="mt-2 text-sm leading-relaxed text-contrast-500 @xl:text-base">
                  {description}
                </p>
              )}
              {Boolean(note) && (
                <p className="mt-2 text-xs font-semibold leading-relaxed text-[var(--button-primary-background,#d90716)]">
                  {note}
                </p>
              )}
              {points.length > 0 && (
                // On a stepped form the promises step aside for the last step (the visitor's
                // details), so the card stays short where it matters.
                <ul className="mt-4 grid w-fit max-w-full gap-x-8 gap-y-2 group-has-[li[aria-current=step]:last-child]/card:hidden @md:grid-cols-[max-content_max-content]">
                  {points.map((point) => (
                    <li className="inline-flex items-center gap-2 text-sm font-medium" key={point}>
                      <StarCheck
                        aria-hidden
                        className="shrink-0 text-[var(--button-primary-background,#d90716)]"
                        size={18}
                      />
                      {point}
                    </li>
                  ))}
                </ul>
              )}
              {/* Compact inputs with the site's pink hairline (#fcb6bb) instead of the grey default.
                  The wrapper is its own container so paired fields stack when the card is narrow. */}
              <div
                className={clsx(
                  steps == null && '[&_button[type=submit]]:w-full',
                  'mt-6 @container [--checkbox-light-unchecked-border:#fcb6bb] [--input-light-border:#fcb6bb] [--radio-group-light-border:#fcb6bb] [--select-light-trigger-border:#fcb6bb] [--textarea-light-border:#fcb6bb] [&_.space-y-6]:space-y-4 [&_button[role=combobox]]:!h-11 [&_button[role=combobox]]:!pl-4 [&_button[role=combobox]]:!text-sm [&_input:not(.ps-12)]:!ps-4 [&_input]:!py-2.5 [&_input]:!pe-4 [&_input]:!text-sm [&_textarea]:!min-h-20 [&_textarea]:!px-4 [&_textarea]:!py-2.5 [&_textarea]:!text-sm',
                )}
              >
                <DynamicForm
                  action={action}
                  fields={fields}
                  linkedDefaults={linkedDefaults}
                  optionLoaders={optionLoaders}
                  steps={steps}
                  submitLabel={submitLabel}
                />
              </div>
              {fine != null && fine !== '' && (
                <p className="mt-4 text-xs text-contrast-500">{fine}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
