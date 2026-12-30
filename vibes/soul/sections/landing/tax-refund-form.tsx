'use client';

import { AntiSpamFields } from '@/vibes/soul/form/anti-spam-fields';
import { TrackingFields } from '@/vibes/soul/form/tracking-fields';

import { useLandingLead } from './use-landing-lead';

const OPTIONS = ['Visit Showroom', 'Design Consult', 'Callback'];

// "Put Your Refund to Work": first name and email, then phone beside the three options; thanks
// the visitor in place.
export function TaxRefundForm({ form, source }: { form: string; source: string }) {
  const lead = useLandingLead({ form, source });

  return (
    <div className="tr-form-box" id="get-in-touch">
      <h2 className="tr-form-title">Put Your Refund to Work</h2>
      <form className="tr-form" noValidate onSubmit={lead.onSubmit}>
        <AntiSpamFields />
        <TrackingFields />
        <div className="tr-input-row">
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
        </div>
        <div className="tr-input-row">
          <input
            aria-label="Phone"
            autoComplete="tel"
            className="tr-input"
            maxLength={14}
            name="phone"
            onChange={(e) => lead.setPhone(e.target.value)}
            placeholder="(555) 123-4567"
            required
            type="tel"
            value={lead.phone}
          />
          <div className="tr-radio-group">
            {OPTIONS.map((option, index) => (
              <label className="tr-radio-label" key={option}>
                <input defaultChecked={index === 0} name="preference" type="radio" value={option} />
                <span className="tr-radio-text">{option}</span>
              </label>
            ))}
          </div>
        </div>
        {lead.message != null && (
          <div aria-live="polite" className={lead.message.ok ? 'tr-form-msg ok' : 'tr-form-msg'}>
            {lead.message.text}
          </div>
        )}
        <div className="tr-input-row tr-submit-row">
          <button className="tr-submit-btn" disabled={lead.pending} type="submit">
            {lead.pending ? 'Sending...' : 'Get In Touch'}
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
