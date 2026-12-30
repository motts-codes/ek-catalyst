import { LazyVideo } from './lazy-video';

export interface ProcessStep {
  id: string;
  title: string;
  desc: string;
  theme: 'red' | 'dark';
}

export const ASSEMBLED_STEPS: ProcessStep[] = [
  {
    id: '01',
    title: 'Browse',
    desc: 'Filter by style, finish, and price - every cabinet you see is in stock and ready to ship, no surprises.',
    theme: 'red',
  },
  {
    id: '02',
    title: 'Select',
    desc: 'Choose your style and finish - each line comes as a complete 10x10 assembled kitchen, ready to ship.',
    theme: 'dark',
  },
  {
    id: '03',
    title: 'Order',
    desc: "Check out online in a few minutes and we'll pull your order from warehouse the same day.",
    theme: 'red',
  },
  {
    id: '04',
    title: 'Make Memories',
    desc: 'Your cabinets arrive fully assembled and at your door — in days, not months.',
    theme: 'dark',
  },
];

export const CONSULT_STEPS: ProcessStep[] = [
  {
    id: '01',
    title: 'Share your space',
    desc: 'Send us dimensions, a few photos, or just tell us your wishlist. No measurements? We’ll help.',
    theme: 'red',
  },
  {
    id: '02',
    title: 'Design together',
    desc: 'A designer walks you through styles, finishes and layouts — virtual or in a showroom.',
    theme: 'dark',
  },
  {
    id: '03',
    title: 'See your quote',
    desc: 'A clear, itemized price — with 0% APR financing and a price-match guarantee. No surprises.',
    theme: 'red',
  },
  {
    id: '04',
    title: 'We handle the rest',
    desc: 'Assembled cabinets arrive at your door — doors on, drawers in — in days, not months.',
    theme: 'dark',
  },
];

// "The process": the cabinet arch clip and four step cards.
export function ProcessSteps({ steps = ASSEMBLED_STEPS }: { steps?: ProcessStep[] }) {
  return (
    <section className="ek-process-section">
      <div className="ek-process-container container">
        <div className="ek-process-header text-center">
          <span className="ek-tagline">THE PROCESS</span>
          <h2 className="ek-section-title">
            From your first click to your new
            <br />
            kitchen &ndash; <span className="ek-text-red">four simple steps.</span>
          </h2>
        </div>

        <div className="ek-process-media text-center">
          <div className="ek-media-wrapper">
            <LazyVideo className="ek-arch-video" src="/videos/landing/EK_Cabinets.webm" />
          </div>
        </div>

        <div className="row align-items-stretch justify-content-center ek-steps-row">
          {steps.map((step) => (
            <div className="col-lg-3 col-md-6 col-12 mb-4" key={step.id}>
              <div className={`ek-step-card theme-${step.theme}`}>
                <div className="ek-step-header">
                  <span className="ek-step-label">
                    STEP <span className="ek-step-num">{step.id}</span>
                  </span>
                </div>
                <div className="ek-step-body">
                  <h3 className="ek-step-title">{step.title}</h3>
                  <p className="ek-step-desc">{step.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
