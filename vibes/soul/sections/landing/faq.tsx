'use client';

import { useState } from 'react';

export interface LandingFaq {
  question: string;
  answer: string;
}

export const ASSEMBLED_FAQS: LandingFaq[] = [
  {
    question: 'Difference between assembled and RTA cabinets — and why does it matter?',
    answer:
      "RTA (ready-to-assemble) cabinets ship flat and require you to build each cabinet before installation — that's 45 minutes or more per cabinet. Express Kitchens assembled cabinets arrive fully built, doors on and drawers in, ready to go straight to your walls. No tools, no instructions, no lost weekend.",
  },
  {
    question: 'What are the cabinets actually made from?',
    answer:
      'All our cabinet boxes are constructed from 3/4" solid plywood — not particle board or MDF. Plywood is stronger, holds screws better, and resists moisture.',
  },
  {
    question: 'Are the cabinets durable enough for everyday use?',
    answer:
      'Absolutely. Our cabinets are robotically assembled for precision fit and finish, then tested to KCMA standards. The dovetail drawer boxes and full-extension glides are built to handle daily use for decades.',
  },
  {
    question: 'Do the doors and drawers come with soft close?',
    answer:
      'Yes — every door and drawer across every style includes soft-close hinges and glides as standard. No upgrades needed, no extra cost.',
  },
  {
    question: 'Can I see the cabinets before I order?',
    answer:
      'Yes! We have 6 showrooms across the Northeast. You can also request a free design consult — virtual or in-home — before placing any order.',
  },
  {
    question: 'Do you offer customization options?',
    answer:
      'Our standard lines come as complete 10X10 kitchen packages. For custom sizing, our design team can work with you to build a custom configuration.',
  },
  {
    question: 'How quickly will my cabinets arrive?',
    answer:
      'In-stock styles ship within 1–3 business days and typically arrive within 1–2 weeks. Special-order styles have a lead time of 12–16 weeks.',
  },
  {
    question: 'What happens if something arrives damaged?',
    answer:
      "Photograph any damage on delivery, submit a claim within 48 hours, and we'll ship replacement pieces at no charge.",
  },
  {
    question: 'What warranty do the cabinets come with?',
    answer:
      'All Express Kitchens assembled cabinets come with a 1 year warranty on the cabinet box.',
  },
  {
    question: 'Do you offer financing?',
    answer:
      'Yes. We offer 0% APR financing to Qualified customers through Green sky financing plans. To Apply contact us via chat or call 860-247-1000.',
  },
];

// One-open-at-a-time accordion; the first question starts open. The answer slides on max-height.
export function LandingFaqSection({ faqs = ASSEMBLED_FAQS }: { faqs?: LandingFaq[] }) {
  const [open, setOpen] = useState(0);

  return (
    <section className="ek-faq-section">
      <div className="ek-faq-container container">
        <div className="ek-faq-header text-center">
          <span className="ek-tagline-cream">GOOD QUESTIONS</span>
          <h2 className="ek-section-title">
            Your questions, <span className="ek-text-red">answered honestly.</span>
          </h2>
        </div>

        <div className="ek-faq-accordion">
          {faqs.map((faq, index) => {
            const active = index === open;

            return (
              <div className={active ? 'ek-faq-item active' : 'ek-faq-item'} key={faq.question}>
                <button
                  aria-expanded={active}
                  className="ek-faq-question"
                  onClick={() => setOpen(active ? -1 : index)}
                  type="button"
                >
                  <span className="ek-faq-text">{faq.question}</span>
                  <span className="ek-faq-icon" />
                </button>
                <div
                  className="ek-faq-answer-wrapper"
                  style={{ maxHeight: active ? '400px' : '0px' }}
                >
                  <div className="ek-faq-answer">{faq.answer}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
