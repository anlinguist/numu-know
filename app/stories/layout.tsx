import type { Metadata } from 'next';
import { APP_DOMAIN } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Stories - Numu Know',
  description: 'Browse and read interactive Numu language stories with word-by-word translations and linguistic annotations.',
  openGraph: {
    title: 'Stories - Numu Know',
    description: 'Browse and read interactive Numu language stories with word-by-word translations.',
    url: `${APP_DOMAIN}/stories`,
  },
};

import StoriesShell from '@/components/Stories/StoriesShell';
import { storiesFixture } from '@/lib/e2e-fixtures';

export default async function StoriesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Always null in production; see lib/e2e-fixtures.ts.
  const fixture = await storiesFixture();
  return <StoriesShell fixture={fixture}>{children}</StoriesShell>;
}
