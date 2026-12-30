'use client';

import { type SubmitEvent, useState, useTransition } from 'react';

import { AntiSpamFields } from '@/vibes/soul/form/anti-spam-fields';
import { TrackingFields } from '@/vibes/soul/form/tracking-fields';
import { submitLandingLead } from '~/lib/forms/landing-lead';

import { formatPhone } from './phone';

export interface RedFormOption {
  value: string;
  /** Shown text when it differs from the stored value. */
  label?: string;
  checked?: boolean;
}

export const REMODEL_OPTIONS: RedFormOption[] = [
  { value: 'At Home Consult', checked: true },
  { value: 'Virtual Consult' },
  { value: 'Get a callback' },
  { value: 'Visit Showroom' },
];

interface Props {
  form: string;
  source: string;
  /** Where the thank-you page sends the visitor afterwards; omit to thank them in place. */
  next?: string;
  title: string;
  /** Small line above the options ("Select one"). */
  radioHeader?: string;
  namePlaceholder?: string;
  options: RedFormOption[];
  submitLabel: string;
  /** Button text after an in-place thank-you (the countertop page's "Send My Info"). */
  submittedLabel?: string;
}

// The cream form box on the red landing pages: first name, email, phone beside the radio
// options. On success the visitor goes to the landing thank-you page, then `next`.
export function RemodelForm({
  form,
  source,
  next,
  title,
  radioHeader,
  namePlaceholder = 'First Name*',
  options,
  submitLabel,
  submittedLabel,
}: Props) {
  const [pending, startTransition] = useTransition();
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [sent, setSent] = useState(false);

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const element = event.currentTarget;
    const data = new FormData(element);
    const raw = data.get('name');
    const name = typeof raw === 'string' ? raw.trim() : '';

    setMessage(null);
    startTransition(async () => {
      const result = await submitLandingLead({ form, source }, data);

      if (!result.ok) {
        setMessage({
          ok: false,
          text: `⚠ ${result.error ?? 'Something went wrong. Please try again.'}`,
        });

        return;
      }

      if (next != null) {
        const params = new URLSearchParams({ name, next });

        window.location.assign(`/lp/thank-you?${params.toString()}`);

        return;
      }

      // The countertop page thanks the visitor in place and clears the fields.
      setMessage({
        ok: true,
        text: `✓ Thanks, ${name}. A member of our team will be in touch within a business day.`,
      });
      setSent(true);
      element.reset();
      setPhone('');
    });
  };

  const buttonLabel = sent && submittedLabel != null ? submittedLabel : submitLabel;

  return (
    <div className="tr-form-box" id="book-consult">
      <h2 className="tr-form-title">
        <span className="tr-form-title-bold">{title}</span>
      </h2>
      <form className="tr-form" noValidate onSubmit={onSubmit}>
        <AntiSpamFields />
        <TrackingFields />
        <div className="tr-input-row">
          <div className="tr-input-column">
            <input
              aria-label={namePlaceholder.replace('*', '')}
              autoComplete={namePlaceholder.startsWith('First') ? 'given-name' : 'name'}
              className="tr-input"
              name="name"
              placeholder={namePlaceholder}
              required
              type="text"
            />
            <input
              aria-label="Email"
              autoComplete="email"
              className="tr-input"
              name="email"
              placeholder="Email*"
              required
              type="email"
            />
            <input
              aria-label="Phone"
              autoComplete="tel"
              className="tr-input"
              maxLength={14}
              name="phone"
              onChange={(e) => setPhone(formatPhone(e.target.value))}
              placeholder="(555) 123-4567"
              required
              type="tel"
              value={phone}
            />
          </div>
          <div>
            {radioHeader != null && <p className="tr-radio-group-header">{radioHeader}</p>}
            <div className="tr-radio-group">
              {options.map((option) => (
                <label className="tr-radio-label" key={option.value}>
                  <input
                    defaultChecked={option.checked}
                    name="preference"
                    type="radio"
                    value={option.value}
                  />
                  <span className="tr-radio-text">{option.label ?? option.value}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {message != null && (
          <div aria-live="polite" className={message.ok ? 'tr-form-msg ok' : 'tr-form-msg'}>
            {message.text}
          </div>
        )}

        <div className="tr-input-row tr-submit-row">
          <button className="tr-submit-btn" disabled={pending} type="submit">
            {pending ? 'Sending...' : buttonLabel}
          </button>
          <div className="tr-disclaimer">
            *Your details stay with us - no spam, ever. View{' '}
            <a href="/privacy-policy">Privacy Policy</a>
          </div>
        </div>
      </form>
    </div>
  );
}
