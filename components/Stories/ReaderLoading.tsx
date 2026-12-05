'use client';

import { usePathname } from 'next/navigation';
import Loading from '@/components/Layout/Loading';
import classes from './Stories.module.css';

/**
 * The stories route's loading state (app/stories/loading.tsx). Next renders it as the layout's children, beside
 * the list, so it must be the reader pane: the same CSS that hides the reader on the mobile list view then hides
 * this too, and the list stays full width. With a story in the URL it shows on mobile, like the reader.
 */
export default function ReaderLoading() {
    const pathname = usePathname();
    const slug = pathname?.replace("/stories/", "").replace("/stories", "").replaceAll("/", "") || "";
    return (
        <div className={`${classes.chosenDoc} ${slug.length > 0 ? classes.visibleOnMobile : ''}`} data-stories-reader>
            <Loading variant="fill" label="Loading story" />
        </div>
    );
}
