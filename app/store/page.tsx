'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import PageLoader from '@/components/Layout/PageLoader';

const Store = dynamic(() => import('@/components/Store/Store'), {
  ssr: false,
  loading: () => <PageLoader />,
});

export default function StorePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Store />
    </Suspense>
  );
}
