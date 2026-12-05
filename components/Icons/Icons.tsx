import type { ReactNode } from 'react';
import classes from './Icons.module.css';

/*
 * Small inline marker icons. One style for all of them: 24px grid drawn at 18px,
 * 2px round strokes, no fill, coloured by currentColor (the clay accent, see Icons.module.css).
 * They are decorative (aria-hidden): always pair them with text that says the same thing.
 */
function MarkerIcon({ children }: { children: ReactNode }) {
    return (
        <svg
            className={classes.icon}
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            {children}
        </svg>
    );
}

/** Home page. */
export function HomeIcon() {
    return (
        <MarkerIcon>
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9v12h14V9" />
            <path d="M10 21v-6h4v6" />
        </MarkerIcon>
    );
}

/** Learning resources. */
export function LearnIcon() {
    return (
        <MarkerIcon>
            <path d="M2 9l10-5 10 5-10 5z" />
            <path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
            <path d="M22 9v6" />
        </MarkerIcon>
    );
}

/** The stories collection (a closed book). */
export function StoriesIcon() {
    return (
        <MarkerIcon>
            <path d="M4 19V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h14" />
            <path d="M9 7h7" />
        </MarkerIcon>
    );
}

/** The story being read right now (an open book). */
export function ReadingIcon() {
    return (
        <MarkerIcon>
            <path d="M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2z" />
            <path d="M22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z" />
        </MarkerIcon>
    );
}

/** An unpublished draft (a page with a pencil). */
export function DraftIcon() {
    return (
        <MarkerIcon>
            <path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L13 14l-4 1 1-4z" />
        </MarkerIcon>
    );
}

/** Create something new. */
export function CreateIcon() {
    return (
        <MarkerIcon>
            <path d="M12 5v14" />
            <path d="M5 12h14" />
        </MarkerIcon>
    );
}

/** A read-only field (a padlock). */
export function LockIcon() {
    return (
        <MarkerIcon>
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </MarkerIcon>
    );
}
