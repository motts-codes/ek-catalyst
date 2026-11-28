import { Metadata } from 'next';

import { pageMeta } from '~/lib/seo/page-meta';

import { ExplainerFor } from '../_explainer/page-for';

interface Props {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = pageMeta('/mykitchen/what-are-rta-cabinets');

// "What are RTA cabinets?" — the ready-to-assemble explainer.
export default async function WhatAreRtaCabinets({ params }: Props) {
  const { locale } = await params;

  return <ExplainerFor locale={locale} program="rta" />;
}
