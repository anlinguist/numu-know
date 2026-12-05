'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import PageLoader from '@/components/Layout/PageLoader';

const Settings = dynamic(() => import('@/components/Settings/Settings'), {
  ssr: false,
  loading: () => <PageLoader />,
});

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Settings />
    </Suspense>
  );
}
