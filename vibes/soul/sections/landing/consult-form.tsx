'use client';

import { type SubmitEvent, useState, useTransition } from 'react';

import { AntiSpamFields } from '@/vibes/soul/form/anti-spam-fields';
import { TrackingFields } from '@/vibes/soul/form/tracking-fields';
import { submitLandingLead } from '~/lib/forms/landing-lead';

import { formatPhone } from './phone';

const OPTIONS: Array<{ value: string; label: string; checked?: boolean }> = [
  { value: 'Virtual Consult', label: 'Virtual' },
  { value: 'At Home Consult', label: 'Home', checked: true },
  { value: 'Visit Showroom', label: 'Visit Showroom' },
  { value: 'Get a callback', label: 'Callback' },
];

interface Props {
  form: string;
  source: string;
  /** Where the thank-you page sends the visitor afterwards. */
  next: string;
}

// The red "Book FREE 3D Design Consult" box: name, email, phone, how to meet. On success the
// visitor goes to the landing thank-you page, which forwards to `next`.
export function ConsultForm({ form, source, next }: Props) {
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
    <div className="tr-right-col" id="book-consult">
      <h2 className="tr-form-title">
        Book FREE 3D Design Consult <span>Virtual or At Home</span>
      </h2>
      <form className="tr-form" noValidate onSubmit={onSubmit}>
        <AntiSpamFields />
        <TrackingFields />
        <div className="tr-form-group">
          <input
            aria-label="Full name"
            autoComplete="name"
            className="tr-input"
            name="name"
            placeholder="Full Name*"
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
            aria-label="Contact number"
            autoComplete="tel"
            className="tr-input"
            maxLength={14}
            name="phone"
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            placeholder="Contact Number*"
            required
            type="tel"
            value={phone}
          />
        </div>

        <div className="tr-radio-group-inline">
          {OPTIONS.map((option) => (
            <label className="tr-radio-label" key={option.value}>
              <input
                defaultChecked={option.checked}
                name="preference"
                type="radio"
                value={option.value}
              />
              <span className="tr-radio-text">{option.label}</span>
            </label>
          ))}
        </div>

        {error != null && (
          <div aria-live="polite" className="tr-form-msg">
            {error}
          </div>
        )}

        <button className="tr-submit-btn" disabled={pending} type="submit">
          {pending ? 'Sending...' : 'Book my free consult →'}
        </button>

        <div className="tr-form-footer-text">Your details stay with us – no spam, ever.</div>
      </form>
    </div>
  );
}
