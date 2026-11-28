import { Metadata } from 'next';

import { pageMeta } from '~/lib/seo/page-meta';

import { ExplainerFor } from '../_explainer/page-for';

interface Props {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = pageMeta('/mykitchen/what-are-assembled-cabinets');

// "What are assembled cabinets?" — the assembled explainer.
export default async function WhatAreAssembledCabinets({ params }: Props) {
  const { locale } = await params;

  return <ExplainerFor locale={locale} program="assembled" />;
}
