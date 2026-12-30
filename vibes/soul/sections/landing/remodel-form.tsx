'use client';

import { type SubmitEvent, useState, useTransition } from 'react';

import { AntiSpamFields } from '@/vibes/soul/form/anti-spam-fields';
import { TrackingFields } from '@/vibes/soul/form/tracking-fields';
import { submitLandingLead } from '~/lib/forms/landing-lead';

import { formatPhone } from './phone';

export interface RedFormOption {
  value: string;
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
  /** Where the thank-you page sends the visitor afterwards. */
  next: string;
  title: string;
  options: RedFormOption[];
  submitLabel: string;
}

// The cream form box on the red landing pages: first name, email, phone beside the radio
// options. On success the visitor goes to the landing thank-you page, then `next`.
export function RemodelForm({ form, source, next, title, options, submitLabel }: Props) {
  const [pending, startTransition] = useTransition();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const data = new FormData(event.currentTarget);
    const raw = data.get('name');
    const name = typeof raw === 'string' ? raw.trim() : '';

    setError(null);
    startTransition(async () => {
      const result = await submitLandingLead({ form, source }, data);

      if (result.ok) {
        const params = new URLSearchParams({ name, next });

        window.location.assign(`/lp/thank-you?${params.toString()}`);
      } else {
        setError(`⚠ ${result.error ?? 'Something went wrong. Please try again.'}`);
      }
    });
  };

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
              aria-label="First name"
              autoComplete="given-name"
              className="tr-input"
              name="name"
              placeholder="First Name*"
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
          <div className="tr-radio-group">
            {options.map((option) => (
              <label className="tr-radio-label" key={option.value}>
                <input
                  defaultChecked={option.checked}
                  name="preference"
                  type="radio"
                  value={option.value}
                />
                <span className="tr-radio-text">{option.value}</span>
              </label>
            ))}
          </div>
        </div>

        {error != null && (
          <div aria-live="polite" className="tr-form-msg">
            {error}
          </div>
        )}

        <div className="tr-input-row tr-submit-row">
          <button className="tr-submit-btn" disabled={pending} type="submit">
            {pending ? 'Sending...' : submitLabel}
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
