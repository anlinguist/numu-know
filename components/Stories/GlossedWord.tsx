'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Popover } from '@mantine/core';

// An interlinear word with its gloss card. The card opens on hover (as Mantine's HoverCard did), on keyboard focus
// and on a tap or click, so keyboard, screen-reader and touch users can reach it too. Escape closes it and leaves focus
// on the word; a click or tap elsewhere closes it. While open, the word is aria-describedby the card, and only one
// card is open (and in the DOM) at a time.

const OPEN_EVENT = 'numu:gloss-open';
// Same as HoverCard's default closeDelay, so the pointer can move from the word into the card.
const CLOSE_DELAY_MS = 150;

interface GlossedWordProps {
    /** The word as shown in the text. */
    word: ReactNode;
    className?: string;
    style?: CSSProperties;
    dropdownClassName?: string;
    /** The card's content. */
    children: ReactNode;
}

export default function GlossedWord({ word, className, style, dropdownClassName, children }: GlossedWordProps) {
    const dropdownId = `${useId()}-gloss`;
    const [opened, setOpened] = useState(false);
    const closeTimer = useRef<number | null>(null);
    const targetRef = useRef<HTMLSpanElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    // True when focus or a tap/click opened the card: then it stays open when the pointer leaves.
    const pinned = useRef(false);

    const cancelClose = () => {
        if (closeTimer.current !== null) {
            window.clearTimeout(closeTimer.current);
            closeTimer.current = null;
        }
    };
    const open = () => {
        cancelClose();
        setOpened(true);
    };
    const pin = () => {
        pinned.current = true;
        open();
    };
    const close = () => {
        cancelClose();
        pinned.current = false;
        setOpened(false);
    };
    const scheduleClose = () => {
        cancelClose();
        closeTimer.current = window.setTimeout(() => {
            closeTimer.current = null;
            pinned.current = false;
            setOpened(false);
        }, CLOSE_DELAY_MS);
    };

    // Only one gloss open at a time: opening this one closes any other.
    useEffect(() => {
        if (!opened) return;
        const onOtherOpened = (e: Event) => {
            if ((e as CustomEvent<string>).detail === dropdownId) return;
            pinned.current = false;
            setOpened(false);
        };
        window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: dropdownId }));
        window.addEventListener(OPEN_EVENT, onOtherOpened);
        return () => window.removeEventListener(OPEN_EVENT, onOtherOpened);
    }, [opened, dropdownId]);

    useEffect(() => () => {
        if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    }, []);

    const isInside = (node: EventTarget | null) =>
        node instanceof Node && (!!targetRef.current?.contains(node) || !!dropdownRef.current?.contains(node));

    // Leaving with the pointer closes the card, unless focus or a tap opened it: then it stays open until focus moves
    // on, Escape, or a tap elsewhere.
    const onPointerLeave = () => {
        if (pinned.current) return;
        scheduleClose();
    };

    return (
        <Popover
            opened={opened}
            onChange={(o) => (o ? open() : close())}
            width={300}
            position="top"
            withArrow
            arrowSize={12}
            shadow="md"
            offset={-5}
            withRoles={false}
            returnFocus={false}
            closeOnEscape={false}
        >
            <Popover.Target>
                <span
                    ref={targetRef}
                    tabIndex={0}
                    className={className}
                    style={style}
                    aria-describedby={opened ? dropdownId : undefined}
                    onMouseEnter={open}
                    onMouseLeave={onPointerLeave}
                    onFocus={pin}
                    onBlur={(e) => {
                        if (!isInside(e.relatedTarget)) close();
                    }}
                    // Opens rather than toggles: a tap fires focus and then click, and a toggle would undo the focus.
                    onClick={pin}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape' && opened) {
                            e.stopPropagation();
                            close();
                        }
                    }}
                >
                    {word}
                </span>
            </Popover.Target>
            <Popover.Dropdown
                ref={dropdownRef}
                id={dropdownId}
                role="tooltip"
                className={dropdownClassName}
                onMouseEnter={cancelClose}
                onMouseLeave={onPointerLeave}
                onBlur={(e) => {
                    if (!isInside(e.relatedTarget)) close();
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                        e.stopPropagation();
                        targetRef.current?.focus();
                        close();
                    }
                }}
            >
                {children}
            </Popover.Dropdown>
        </Popover>
    );
}
