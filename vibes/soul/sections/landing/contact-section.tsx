'use client';

import { type SubmitEvent, useState, useTransition } from 'react';

import { AntiSpamFields } from '@/vibes/soul/form/anti-spam-fields';
import { TrackingFields } from '@/vibes/soul/form/tracking-fields';
import { submitLandingLead } from '~/lib/forms/landing-lead';

const OPTIONS = ['Visit Showroom', 'Design Consult', 'Callback'];

const INFO = [
  {
    icon: 'dresser.svg',
    title: 'VISIT A SHOWROOM',
    text: "We'll confirm your nearest location and what to expect when you arrive",
  },
  {
    icon: 'design_services.svg',
    title: 'SCHEDULE FREE DESIGN CONSULT',
    text: 'A free session with one of our designer - Virtual or In-home',
  },
  {
    icon: 'phone_callback.svg',
    title: 'REQUEST A CALLBACK',
    text: 'Tell us when suits you and a real person will call',
  },
];

// (555) 123-4567 as the visitor types, ten digits at most.
const formatPhone = (raw: string) => {
  const digits = raw.replace(/\D/g, '').slice(0, 10);
  let out = digits.length > 0 ? `(${digits.slice(0, 3)}` : '';

  if (digits.length >= 4) out += `) ${digits.slice(3, 6)}`;
  if (digits.length >= 7) out += `-${digits.slice(6, 10)}`;

  return out;
};

// "Want to talk it through before you order?": the short lead form plus the three ways EK will
// follow up. Posts through submitLandingLead (lib/forms/landing-lead.ts).
export function LandingContactSection({ form, source }: { form: string; source: string }) {
  const [pending, startTransition] = useTransition();
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const element = event.currentTarget;
    const data = new FormData(element);
    const raw = data.get('name');
    const name = typeof raw === 'string' ? raw.trim() : '';

    setMessage(null);
    startTransition(async () => {
      const result = await submitLandingLead({ form, source }, data);

      if (result.ok) {
        setMessage({ ok: true, text: `✓ Thank you ${name}! We'll be in touch shortly.` });
        element.reset();
        setPhone('');
      } else {
        setMessage({
          ok: false,
          text: `⚠ ${result.error ?? 'Something went wrong. Please try again.'}`,
        });
      }
    });
  };

  return (
    <section className="ek-contact-section" id="contact">
      <div className="container">
        <div className="ek-contact-card">
          <div className="ek-contact-header text-center">
            <span className="ek-tagline-blue">WE&apos;RE HERE WHEN YOU&apos;RE READY</span>
            <h2 className="ek-section-title">
              Want to <span className="ek-text-red">talk it through</span> before you order?
            </h2>
            <p className="ek-contact-subtitle">
              Leave your details and we&apos;ll reach out the way that works best for you.
            </p>
          </div>

          <div className="row align-items-start contact-details">
            <div className="col-lg-6 col-md-12 ek-form-col">
              <form className="ek-contact-form" noValidate onSubmit={onSubmit}>
                <AntiSpamFields />
                <TrackingFields />
                <input
                  aria-label="First name"
                  autoComplete="given-name"
                  className="ek-input"
                  name="name"
                  placeholder="First Name*"
                  required
                  type="text"
                />
                <input
                  aria-label="Email"
                  autoComplete="email"
                  className="ek-input"
                  name="email"
                  placeholder="Email*"
                  required
                  type="email"
                />
                <input
                  aria-label="Phone"
                  autoComplete="tel"
                  className="ek-input"
                  maxLength={14}
                  name="phone"
                  onChange={(e) => setPhone(formatPhone(e.target.value))}
                  placeholder="(555) 123-4567"
                  required
                  type="tel"
                  value={phone}
                />

                <div className="ek-radio-group">
                  {OPTIONS.map((option, index) => (
                    <label className="ek-radio-label" key={option}>
                      <input
                        defaultChecked={index === 0}
                        name="preference"
                        type="radio"
                        value={option}
                      />
                      {option}
                    </label>
                  ))}
                </div>

                <button className="ek-btn-submit" disabled={pending} type="submit">
                  {pending ? 'Sending...' : 'Get In Touch'}
                </button>

                {message != null && (
                  <div aria-live="polite" className={`ek-form-msg ${message.ok ? 'ok' : 'err'}`}>
                    {message.text}
                  </div>
                )}

                <p className="ek-form-disclaimer">
                  *Your details stay with us - no spam, ever. View{' '}
                  <a href="/privacy-policy">Privacy Policy</a>
                </p>
              </form>
            </div>

            <div className="col-lg-6 col-md-12 ek-info-col">
              {INFO.map((item) => (
                <div className="ek-info-item" key={item.title}>
                  <div className="ek-info-icon">
                    <img
                      alt=""
                      height={32}
                      loading="lazy"
                      src={`/images/landing/${item.icon}`}
                      width={32}
                    />
                  </div>
                  <div className="ek-info-text">
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
