import classes from './Loading.module.css';

interface LoadingProps {
    /** What is loading, for screen readers and the visible caption, e.g. "Loading stories". */
    label?: string;
    /**
     * Where it sits:
     * - "page": fills the space below the header (route and dynamic-import fallbacks).
     * - "fill": covers its positioned parent (a pane, card or dialog body) with a translucent backdrop.
     * - "block": a centred block in normal flow, for a section whose content hasn't arrived.
     */
    variant?: 'page' | 'fill' | 'block';
}

/** The app's one loading indicator: a clay ring, centred both ways in the region that is loading. */
export default function Loading({ label = 'Loading', variant = 'block' }: LoadingProps) {
    return (
        <div role="status" aria-label={label} className={`${classes.root} ${classes[variant]}`}>
            <span className={classes.content} data-loading-content>
                <span className={classes.spinner} data-loading-spinner aria-hidden="true" />
                <span className={classes.caption} aria-hidden="true">{label}…</span>
            </span>
        </div>
    );
}
