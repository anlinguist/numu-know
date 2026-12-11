// Browser-test fixtures for the stories pages.
//
// The sandbox and CI can't reach Firestore or sign in, so admin-only screens (the story creator, the Edit Word
// dialog) can't otherwise be exercised by Playwright. When the server is started with NUMU_E2E_FIXTURES=1
// (playwright.config.ts does this) AND the request carries the E2E_ADMIN_COOKIE cookie, the stories pages render
// the dev seed's placeholder stories with the admin UI instead of reading Firestore.
//
// This only changes what the browser displays. It grants nothing: every write still goes through a server action
// or route handler that verifies a real Firebase ID token and admin claim, and fixture mode has no token.
// Production never sets NUMU_E2E_FIXTURES, so the cookie is ignored there.
import { cookies } from 'next/headers';
import { STORIES } from '@/seed/fixtures.mjs';
import { storyAudioBucket, storyAudioUrl } from '@/lib/story-audio';
import type { StoriesFixture, StoryContent } from '@/types/story';

export const E2E_ADMIN_COOKIE = 'numu-e2e-admin';

type SeedStory = { title: string; data: StoryContent; audio?: unknown };

export async function storiesFixture(): Promise<StoriesFixture | null> {
    if (process.env.NUMU_E2E_FIXTURES !== '1') return null;
    const jar = await cookies();
    if (jar.get(E2E_ADMIN_COOKIE)?.value !== '1') return null;

    const live = STORIES.live as SeedStory[];
    const drafts = STORIES.drafts as SeedStory[];
    const stories: StoriesFixture['stories'] = {};
    // Seed stories with audio get their Storage URL, so the page shows the player (tests answer the URL themselves).
    const bucket = storyAudioBucket({
        FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    });
    for (const s of live) {
        stories[s.title] = { status: 'live', data: s.data };
        if (s.audio && bucket) stories[s.title].audioUrl = storyAudioUrl(bucket, s.title);
    }
    for (const s of drafts) stories[s.title] = { status: 'draft', data: s.data };

    return {
        isAdmin: true,
        documentList: live.map((s) => s.title).sort((a, b) => a.localeCompare(b)),
        draftsList: drafts.map((s) => s.title).sort((a, b) => a.localeCompare(b)),
        stories,
    };
}
