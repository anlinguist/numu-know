'use client';

import dynamic from 'next/dynamic';
import { Suspense, useEffect, useState } from 'react';
import { logger } from '@/lib/logger';
import PageLoader from '@/components/Layout/PageLoader';
import type { BlogPost } from '@/types/story';

const LoadingFallback = PageLoader;

const Learn = dynamic(() => import('@/components/Learn/Learn'), {
  ssr: false,
  loading: () => <LoadingFallback />,
});

export default function LearnPage() {
  // null while loading, so the page can tell "loading" from "no posts".
  const [blogPosts, setBlogPosts] = useState<BlogPost[] | null>(null);

  useEffect(() => {
    const fetchBlogPosts = async () => {
      try {
        const response = await fetch('https://public-api.wordpress.com/wp/v2/sites/sereneanlinguist.wordpress.com/posts');
        const data = await response.json();
        setBlogPosts(Array.isArray(data) ? data : []);
      } catch (error) {
        logger.error('Error fetching blog posts', { error });
        setBlogPosts([]);
      }
    };
    fetchBlogPosts();
  }, []);

  return (
    <Suspense fallback={<LoadingFallback />}>
      <Learn blogPosts={blogPosts} />
    </Suspense>
  );
}
