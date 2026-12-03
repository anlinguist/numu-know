'use client';

import dynamic from 'next/dynamic';
import Loading from '@/components/Layout/Loading';
import { UnstyledButton, Box, Stack, ScrollArea, TextInput, Text, Title, CloseButton } from '@mantine/core';
import { useState, useRef } from 'react';
import classes from './Stories.module.css';
import { IoIosSearch, IoMdClose } from 'react-icons/io';
import type { Highlights } from '@/types/story';
import { CreateIcon, DraftIcon, ReadingIcon } from '@/components/Icons/Icons';

const Search = dynamic(() => import('@/components/Search/Search'), {
    ssr: false,
});

interface DocsListProps {
    isAdmin: boolean;
    setHighlights: (highlights: Highlights | false) => void;
    docIsSelected: string;
    selectDoc: (doc: string) => void;
    getData: (doc: string) => void;
    chosenDoc: string;
    loading: string;
    documentList: string[];
    draftsList: string[];
}

function DocsList(props: DocsListProps) {
    const [fullscreen, setFullScreen] = useState('')
    const [showClearSearch, setShowClearSearch] = useState('hidden')
    const [searchTerm, setSearchTerm] = useState('')
    const blurInputRef = useRef<HTMLInputElement>(null)

    const createStory = () => {
        props.setHighlights(false)
        props.selectDoc('createnewstory')
    }

    const changedict = (doc: string) => {
        props.setHighlights(false)
        props.selectDoc(doc)
    }

    const numuknowsearch = async (event: React.FormEvent) => {
        event.preventDefault();
        blurAll();
        setFullScreen('fullscreen');
    }

    const blurAll = () => {
        // Use ref to blur the search input
        if (blurInputRef.current) {
            blurInputRef.current.blur();
        }
    }

    // Helper to toggle full screen off
    const handleSetFullScreen = () => {
        setFullScreen('');
    }

    return (
        <Box
            component="section"
            aria-labelledby="stories-list-title"
            className={`${classes.documentSearchContainer} ${props.docIsSelected === 'docisselected' ? classes.hiddenOnMobile : ''}`}
        >
            <Search setHighlights={props.setHighlights} changedict={(e, doc) => changedict(doc)} opened={fullscreen !== ''} onClose={handleSetFullScreen} searchTerm={searchTerm} />

            <Box className={classes.searchHeader}>
                <Text className={classes.eyebrow}>Read</Text>
                <Title order={2} id="stories-list-title" className={classes.listTitle}>Stories</Title>
                <TextInput
                    aria-label="Search stories"
                    placeholder="Search"
                    classNames={{ input: classes.searchInput }}
                    rightSectionWidth={44}
                    ref={blurInputRef}
                    value={searchTerm}
                    onChange={(e) => {
                        setSearchTerm(e.currentTarget.value);
                        if (e.currentTarget.value === "") {
                            setShowClearSearch('hidden')
                        } else {
                            setShowClearSearch('')
                        }
                    }}
                    rightSection={
                        <>
                            {searchTerm && (
                                <CloseButton
                                    aria-label="Clear search"
                                    size={44}
                                    icon={<IoMdClose aria-hidden="true" />}
                                    onClick={() => setSearchTerm('')}
                                />
                            )}
                            {!searchTerm && <IoIosSearch aria-hidden="true" />}
                        </>
                    }
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            numuknowsearch(e);
                        }
                    }}
                />
            </Box>

            <div className={classes.listBody}>
            {
                props.documentList.length === 0 && props.loading !== 'notloading' &&
                <Loading variant="fill" label="Loading stories" />
            }
            <ScrollArea className={classes.documentsContainer} type="auto">
                {
                    props.documentList.length === 0 && props.draftsList.length === 0 && props.loading === 'notloading' && !props.isAdmin &&
                    <Text className={classes.emptyList}>No stories to show right now.</Text>
                }
                <Stack gap="xs" className={classes.documentsList}>
                    {props.isAdmin && props.loading === 'notloading' && (
                        <UnstyledButton
                            onClick={createStory}
                            className={`${classes.indDoc} ${props.chosenDoc === 'createnewstory' ? classes.selectedDoc : ""}`}
                            aria-current={props.chosenDoc === 'createnewstory' ? 'page' : undefined}
                        >
                            {props.chosenDoc === 'createnewstory' ? <ReadingIcon /> : <CreateIcon />}
                            <span>Create a new story</span>
                        </UnstyledButton>
                    )}
                    {
                        props.draftsList.length > 0 &&
                        props.draftsList.map((doc, index) => {
                            return (
                                <UnstyledButton
                                    onClick={() => changedict(doc)}
                                    className={`${classes.indDoc} ${props.chosenDoc === doc ? classes.selectedDoc : ""}`}
                                    aria-current={props.chosenDoc === doc ? 'page' : undefined}
                                    key={`draft-${index}`}
                                >
                                    {props.chosenDoc === doc && <ReadingIcon />}
                                    <span>{doc}</span>
                                    <span className={classes.draftLabel}><DraftIcon />Draft</span>
                                </UnstyledButton>
                            )
                        })
                    }
                    {
                        props.documentList.map((doc, index) => {
                            return (
                                <UnstyledButton
                                    onClick={() => changedict(doc)}
                                    className={`${classes.indDoc} ${props.chosenDoc === doc ? classes.selectedDoc : ""}`}
                                    aria-current={props.chosenDoc === doc ? 'page' : undefined}
                                    key={index}
                                >
                                    {props.chosenDoc === doc && <ReadingIcon />}
                                    <span>{doc}</span>
                                </UnstyledButton>
                            )
                        }
                        )}
                </Stack>
            </ScrollArea>
            </div>
        </Box>
    )
}

export default DocsList;
