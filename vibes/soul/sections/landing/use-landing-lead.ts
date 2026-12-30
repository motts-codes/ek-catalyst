'use client';

import { type SubmitEvent, useState, useTransition } from 'react';

import { submitLandingLead } from '~/lib/forms/landing-lead';

import { formatPhone } from './phone';

interface Options {
  form: string;
  source: string;
  /** Thank-you page forward; omit to thank the visitor in place with `thanks(name)`. */
  next?: string;
  thanks?: (name: string) => string;
}

// What every landing-page form does on submit: post through submitLandingLead, then either go
// to the thank-you page or show the thanks in place and clear the fields. Also keeps the phone
// field formatted as (555) 123-4567.
export function useLandingLead({ form, source, next, thanks }: Options) {
  const [pending, startTransition] = useTransition();
  const [phone, setPhoneRaw] = useState('');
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

      setMessage({
        ok: true,
        text: thanks ? thanks(name) : `✓ Thank you ${name}! We'll be in touch shortly.`,
      });
      setSent(true);
      element.reset();
      setPhoneRaw('');
    });
  };

  return {
    pending,
    message,
    sent,
    phone,
    setPhone: (value: string) => setPhoneRaw(formatPhone(value)),
    onSubmit,
  };
}
