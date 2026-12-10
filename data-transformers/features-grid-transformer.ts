import { removeEdgesAndNodes } from '@bigcommerce/catalyst-client';

export interface FeatureCell {
  image: string;
  title: string;
  /** Paragraphs, separated by blank lines. */
  text: string;
  /** Bullet points under the text (the "Why choose" list). */
  bullets: string[];
}

export interface FeatureStep {
  image: string;
  title: string;
  text: string;
}

export interface FeaturesGrid {
  /** `tiles`: 3-column picture tiles under a fixed "Highlights" heading (the default).
   *  `rows`: Amazon-style rows, text one side and the picture the other, alternating, under the
   *  authored headline; then the numbered steps when given. */
  layout: 'tiles' | 'rows';
  headline: string;
  description: string;
  features: FeatureCell[];
  stepsTitle: string;
  steps: FeatureStep[];
}

interface MetafieldConnection {
  edges: Array<{ node: { value: string } }> | null;
}

const str = (value: unknown) => (typeof value === 'string' ? value : '');
const list = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// Parse the `features/grid` product metafield (a JSON string) into a typed FeaturesGrid.
// Returns null if the metafield is absent or the JSON is malformed — the section then renders
// nothing rather than throwing.
export function featuresGridTransformer(
  metafields: MetafieldConnection | null | undefined,
): FeaturesGrid | null {
  const raw = removeEdgesAndNodes(metafields ?? { edges: [] })[0]?.value;

  if (raw == null || raw === '') {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!isRecord(parsed) || !Array.isArray(parsed.features) || parsed.features.length === 0) {
      return null;
    }

    const cells = parsed.features.filter(isRecord);
    const steps = Array.isArray(parsed.steps) ? parsed.steps.filter(isRecord) : [];

    return {
      layout: parsed.layout === 'rows' ? 'rows' : 'tiles',
      headline: str(parsed.headline),
      description: str(parsed.description),
      features: cells.map((feature) => ({
        image: str(feature.image),
        title: str(feature.title),
        text: str(feature.text),
        bullets: list(feature.bullets),
      })),
      stepsTitle: str(parsed.stepsTitle),
      steps: steps.map((step) => ({
        image: str(step.image),
        title: str(step.title),
        text: str(step.text),
      })),
    };
  } catch {
    return null;
  }
}
