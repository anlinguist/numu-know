'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Box } from '@mantine/core';
import classes from './Stories.module.css';
import DocsList from './DocsList';
import { auth, fbfsdb } from "@/lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import type { User } from "firebase/auth";
import { getDoc, doc } from 'firebase/firestore';
import type { UserDocument, Highlights, StoriesFixture } from '@/types/story';
import StoriesContext from './StoriesContext';
import { useRouter, usePathname } from 'next/navigation';

import AudioPlayer from 'react-h5-audio-player';
import 'react-h5-audio-player/lib/styles.css';
import {
    IconPlayerPlayFilled,
    IconPlayerPauseFilled,
    IconRewindBackward5,
    IconRewindForward5,
    IconPlayerSkipBackFilled,
    IconPlayerSkipForwardFilled,
    IconRepeat,
    IconRepeatOff,
    IconVolume,
    IconVolume3,
} from '@tabler/icons-react';

// The player's default icons are fetched at runtime from the Iconify API, which the CSP blocks, leaving the
// buttons blank. Bundle every icon instead: any key left out falls back to Iconify. Sized by the player's CSS
// (font-size on each button); the buttons carry their own aria-labels.
const iconProps = { size: '1em', 'aria-hidden': true } as const;
const PLAYER_ICONS = {
    play: <IconPlayerPlayFilled {...iconProps} />,
    pause: <IconPlayerPauseFilled {...iconProps} />,
    rewind: <IconRewindBackward5 {...iconProps} />,
    forward: <IconRewindForward5 {...iconProps} />,
    previous: <IconPlayerSkipBackFilled {...iconProps} />,
    next: <IconPlayerSkipForwardFilled {...iconProps} />,
    loop: <IconRepeat {...iconProps} />,
    loopOff: <IconRepeatOff {...iconProps} />,
    volume: <IconVolume {...iconProps} />,
    volumeMute: <IconVolume3 {...iconProps} />,
};

type MetadataSetters = {
    setDocumentList: (documents: string[]) => void;
    setDraftsList: (drafts: string[]) => void;
    setIsAdmin: (isAdmin: boolean) => void;
    setNowLoading: (state: string) => void;
};

// Wraps the setters so they do nothing once `isCurrent()` turns false (the user has changed).
function settersWhile(set: MetadataSetters, isCurrent: () => boolean): MetadataSetters {
    return {
        setDocumentList: (documents) => { if (isCurrent()) set.setDocumentList(documents); },
        setDraftsList: (drafts) => { if (isCurrent()) set.setDraftsList(drafts); },
        setIsAdmin: (isAdmin) => { if (isCurrent()) set.setIsAdmin(isAdmin); },
        setNowLoading: (state) => { if (isCurrent()) set.setNowLoading(state); },
    };
}

// Loads the live story list and, for admins, the drafts list, reporting each piece as it arrives.
async function fetchMetadata(user: User | null | undefined, set: MetadataSetters): Promise<void> {
    // Live docs load regardless of user, so the public can see them.
    try {
        let allLiveFB = await getDoc(doc(fbfsdb, `allDocuments/live`));
        if (allLiveFB.exists()) {
            let allLive = allLiveFB.data();
            let allLiveDocuments: string[] = allLive['documents'];
            allLiveDocuments.sort((a: string, b: string) => a.localeCompare(b));
            set.setDocumentList(allLiveDocuments);
        } else {
            set.setNowLoading('notloading');
        }

        if (user) {
            let userDoc = await getDoc(doc(fbfsdb, `users/${user.uid}`))
            if (userDoc.exists()) {
                let userFields = userDoc.data() as UserDocument;
                if (userFields?.admin) {
                    set.setIsAdmin(true)
                    let allDraftsFB = await getDoc(doc(fbfsdb, `allDocuments/drafts`));
                    if (allDraftsFB.exists()) {
                        let allDraftsFull = allDraftsFB.data();
                        let allDrafts: string[] = allDraftsFull['documents']
                        allDrafts.sort((a: string, b: string) => a.localeCompare(b))
                        set.setDraftsList(allDrafts)
                    }
                } else {
                    set.setIsAdmin(false)
                }
            }
        }
        set.setNowLoading('notloading');
    } catch (err) {
        set.setNowLoading('notloading');
    }
}

export default function StoriesShell({ children, fixture = null }: { children: React.ReactNode; fixture?: StoriesFixture | null }) {
    const [user] = useAuthState(auth);
    // With browser-test fixtures (lib/e2e-fixtures.ts) the metadata comes from the fixture, not Firestore.
    const [isAdmin, setIsAdmin] = useState(fixture?.isAdmin ?? false);
    const [nowloading, setNowLoading] = useState(fixture ? "notloading" : "loading");
    const [documentList, setDocumentList] = useState<string[]>(fixture?.documentList ?? []);
    const [draftsList, setDraftsList] = useState<string[]>(fixture?.draftsList ?? []);
    const [highlights, setHighlights] = useState<Highlights | false>(false);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);

    // State for Search/DocsList that needs to persist
    const router = useRouter();
    const pathname = usePathname();

    // Derive selected doc from URL for the list highlighting
    const slug = pathname?.replace("/stories/", "").replace("/stories", "").replaceAll("/", "") || "";
    const decodedSlug = decodeURIComponent(slug);
    // docIsSelected logic: if slug exists, we are viewing a doc.
    const docIsSelected = slug.length > 0 ? 'docisselected' : 'docnotselected';

    // On sign-out, drop the previous user's admin view right away (adjusting state during render).
    const [metadataUser, setMetadataUser] = useState(user);
    if (!fixture && metadataUser !== user) {
        setMetadataUser(user);
        if (!user) {
            setIsAdmin(false);
            setDraftsList([]);
        }
    }

    // The user the latest metadata load is for; results for any other user are ignored.
    const activeUser = useRef(user);

    // (Not short-circuited for test fixtures: it only runs after an admin save, which fixture mode can't make.)
    const loadMetadata = useCallback(
        () => fetchMetadata(user, settersWhile({ setDocumentList, setDraftsList, setIsAdmin, setNowLoading }, () => activeUser.current === user)),
        [user]
    );

    useEffect(() => {
        activeUser.current = user;
        if (fixture) return;
        let ignore = false;
        // Every state update happens once a Firestore read settles, never synchronously here,
        // and none happens after the user changes.
        fetchMetadata(user, settersWhile({ setDocumentList, setDraftsList, setIsAdmin, setNowLoading }, () => !ignore));
        return () => {
            ignore = true;
        };
    }, [user, fixture]);

    const selectDoc = (chosendoc: string): void => {
        router.push("/stories/" + encodeURIComponent(chosendoc));
    }

    // Context value
    const contextValue = {
        isAdmin,
        user,
        documentList,
        draftsList,
        refreshMetadata: loadMetadata,
        nowloading,
        audioUrl,
        setAudioUrl,
        fixture
    };

    return (
        <StoriesContext.Provider value={contextValue}>
            <Box component="main" className={classes.documentPage}>
                <div className={classes.docViewer}>
                    <DocsList
                        isAdmin={isAdmin}
                        setHighlights={setHighlights}
                        docIsSelected={docIsSelected}
                        selectDoc={selectDoc}
                        getData={() => { }} // Not used in DocsList really, or used for "refresh"? DocsList triggers selectDoc mostly.
                        chosenDoc={decodedSlug || 'createnewstory'} // Fallback? Logic in DocsList highlights selected.
                        loading={nowloading}
                        documentList={documentList}
                        draftsList={draftsList}
                    />
                    {children}
                </div>
                {audioUrl && (
                    <div className={classes.audioFooter}>
                        <AudioPlayer
                            autoPlay
                            src={audioUrl}
                            customIcons={PLAYER_ICONS}
                            style={{ boxShadow: 'none', background: 'var(--mantine-color-body)' }}
                        // Custom style to blend in or stick out?
                        // Default styles for h5-audio-player usually have white bg.
                        />
                    </div>
                )}
            </Box>
        </StoriesContext.Provider>
    );
}
