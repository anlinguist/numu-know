'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import PageLoader from '@/components/Layout/PageLoader';

const Dictionary = dynamic(() => import('@/components/Dictionary/Dictionary'), {
  ssr: false,
  loading: () => <PageLoader />,
});

export default function DictionaryPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Dictionary />
    </Suspense>
  );
}
