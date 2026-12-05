'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { auth, logout, fbfsdb } from "@/lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import default_photo from '@/assets/def_prof_pic.jpeg';
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Modal,
    Checkbox,
    Stack,
    Avatar,
    Menu,
    Burger,
    Box,
    Drawer,
    UnstyledButton
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { doc, getDoc } from '@firebase/firestore';
import { updateUserPreferences } from '@/app/actions/story-actions';
import { showError } from '@/lib/notifications';

import { HomeIcon, LearnIcon, StoriesIcon } from '@/components/Icons/Icons';
import classes from './Navigation.module.css';

// Nothing to subscribe to: this only tells the server render and hydration (false)
// apart from client renders after hydration (true).
const subscribeToNothing = () => () => {};

const NAV_LINKS = [
    { href: '/', label: 'Home', Icon: HomeIcon },
    { href: '/learn', label: 'Learn', Icon: LearnIcon },
    { href: '/stories', label: 'Stories', Icon: StoriesIcon },
];

const isActive = (pathname: string | null, href: string): boolean =>
    href === '/' ? pathname === '/' : !!pathname?.startsWith(href);

interface NavBarProps {
    openLoginModal: () => void;
}

function NavBar({ openLoginModal }: NavBarProps) {
    const [user, loading] = useAuthState(auth);
    const [opened, { open, close }] = useDisclosure(false); // For settings modal
    const [drawerOpened, { toggle: toggleDrawer, close: closeDrawer }] = useDisclosure(false); // For mobile drawer

    const [optedIntoBlogPosts, setOptedIntoBlogPosts] = useState(false);
    const [optedIntoStories, setOptedIntoStories] = useState(false);
    // One save per preference at a time, so the checkbox can't drift from what was saved.
    const [saving, setSaving] = useState({ newStories: false, newBlogPosts: false });
    const pathname = usePathname();

    useEffect(() => {
        const obtainUD = async () => {
            if (!user?.uid) return;
            let userdoc = await getDoc(doc(fbfsdb, `users/${user.uid}`));
            if (userdoc.exists()) {
                let userdata = userdoc.data();
                if (userdata['newBlogPosts']) {
                    setOptedIntoBlogPosts(true);
                } else {
                    setOptedIntoBlogPosts(false);
                }
                if (userdata['newStories']) {
                    setOptedIntoStories(true);
                } else {
                    setOptedIntoStories(false);
                }
            }
        }

        if (user) {
            obtainUD().catch(() => {
                // User data fetch failed - will use defaults
            });
        }
    }, [user]);

    // The avatar menu is derived from the auth state. It renders only after hydration, so the
    // first client render matches the server's, and only once auth has resolved.
    const hydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false);
    const userMenu = !hydrated || loading ? null : user ? (
        <Menu shadow="md" width={200} classNames={{ item: classes.menuItem }}>
            <Menu.Target>
                <UnstyledButton aria-label="Account menu" className={classes.avatarButton}>
                    <Avatar src={user.photoURL ? user.photoURL : default_photo.src} alt="" radius="xl" />
                </UnstyledButton>
            </Menu.Target>

            <Menu.Dropdown>
                <Menu.Item onClick={open}>
                    Settings
                </Menu.Item>
                <Menu.Divider />
                <Menu.Item color="red" onClick={logout}>
                    Sign out
                </Menu.Item>
            </Menu.Dropdown>
        </Menu>
    ) : (
        <Menu shadow="md" width={200} classNames={{ item: classes.menuItem }}>
            <Menu.Target>
                <UnstyledButton aria-label="Account menu" className={classes.avatarButton}>
                    <Avatar src={default_photo.src} alt="" radius="xl" />
                </UnstyledButton>
            </Menu.Target>

            <Menu.Dropdown>
                <Menu.Item onClick={openLoginModal}>
                    Sign in
                </Menu.Item>
            </Menu.Dropdown>
        </Menu>
    );

    const savePreference = async (
        key: 'newStories' | 'newBlogPosts',
        value: boolean,
        setOptedIn: (optedIn: boolean) => void
    ) => {
        if (saving[key]) return;
        setSaving((prev) => ({ ...prev, [key]: true }));
        const token = await user?.getIdToken().catch(() => null);
        const result = token
            ? await updateUserPreferences(token, { [key]: value }).catch(() => null)
            : null;
        if (result?.success) {
            setOptedIn(value);
        } else {
            showError({ message: 'Could not save your notification settings' });
        }
        setSaving((prev) => ({ ...prev, [key]: false }));
    }

    const toggleBlogs = () => savePreference('newBlogPosts', !optedIntoBlogPosts, setOptedIntoBlogPosts);

    const toggleStories = () => savePreference('newStories', !optedIntoStories, setOptedIntoStories);

    return (
        <div className={classes.navbar}>
            <Box component="nav" aria-label="Main" visibleFrom="sm">
                <ul className={classes.navList}>
                    {NAV_LINKS.map(({ href, label }) => {
                        const active = isActive(pathname, href);
                        return (
                            <li key={href}>
                                <Link
                                    href={href}
                                    className={`${classes.link} ${active ? classes.linkActive : ""}`}
                                    aria-current={active ? 'page' : undefined}
                                >
                                    {label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </Box>

            {/* User menu; keeps its space while auth resolves so the header doesn't shift */}
            <div className={classes.userMenu}>
                {userMenu}
            </div>

            {/* Mobile menu button */}
            <Burger
                hiddenFrom="sm"
                opened={drawerOpened}
                onClick={toggleDrawer}
                aria-label={drawerOpened ? 'Close navigation' : 'Open navigation'}
                aria-expanded={drawerOpened}
                aria-haspopup="dialog"
                className={classes.burger}
                color="var(--mantine-color-text)"
            />

            <Drawer
                opened={drawerOpened}
                onClose={closeDrawer}
                title="Navigation"
                position="right"
                padding="lg"
                size="xs"
                hiddenFrom="sm"
                closeButtonProps={{ 'aria-label': 'Close navigation', size: 'xl' }}
            >
                <nav aria-label="Main">
                    <ul className={classes.mobileList}>
                        {NAV_LINKS.map(({ href, label, Icon }) => {
                            const active = isActive(pathname, href);
                            return (
                                <li key={href}>
                                    <Link
                                        href={href}
                                        className={`${classes.mobileLink} ${active ? classes.mobileLinkActive : ""}`}
                                        aria-current={active ? 'page' : undefined}
                                        onClick={closeDrawer}
                                    >
                                        <Icon />
                                        {label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            </Drawer>

            <Modal opened={opened} onClose={close} title="Settings" centered>
                <Stack gap="lg">
                    <Checkbox
                        label="Get updated about new blog posts"
                        checked={optedIntoBlogPosts}
                        onChange={toggleBlogs}
                        disabled={saving.newBlogPosts}
                        size="md"
                    />
                    <Checkbox
                        label="Get updated about new interlinear stories"
                        checked={optedIntoStories}
                        onChange={toggleStories}
                        disabled={saving.newStories}
                        size="md"
                    />
                </Stack>
            </Modal>
        </div>
    )
}

export default NavBar;
