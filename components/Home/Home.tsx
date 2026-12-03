'use client';

import { useEffect } from 'react';
import josue_pic from '@/assets/josue_wrpt_shirt.jpeg';
import welcomeData from '@/assets/welcome.json';
import {
    HoverCard,
    Stack,
    Container,
    Title,
    Text,
    Image,
    Card,
    Box
} from '@mantine/core';
import parse from 'html-react-parser';
import { sanitizeHTML } from '@/lib/sanitize';
import classes from './Home.module.css';

import type { BlogPost, Word, WelcomeContent } from '@/types/story';

const welcome = welcomeData as WelcomeContent;

interface HomeProps {
    blogPosts: BlogPost[];
}

function Home({ blogPosts }: HomeProps): React.JSX.Element {
    const capitalize = (s: string): string => {
        if (typeof s !== 'string') return '';
        return s.charAt(0).toUpperCase() + s.slice(1);
    };

    const getWordAtts = (word_obj: Word): React.JSX.Element => {
        const word_obj_keys = Object.keys(word_obj) as (keyof Word)[];
        const priority = [
            'morphology',
            'gloss',
            'notes'
        ];
        const sorted_word_obj_keys = word_obj_keys.sort((a, b) => {
            const aStr = String(a);
            const bStr = String(b);
            const firstIndex = priority.indexOf(aStr);
            const secondIndex = priority.indexOf(bStr);
            return (
                (firstIndex === -1 ? 5 : firstIndex) -
                (secondIndex === -1 ? 5 : secondIndex)
            );
        });

        return (
            <Stack gap="xs">
                {sorted_word_obj_keys.map((att) => {
                    // Ensure att is treated as a string for comparison
                    const attStr = String(att);
                    if (attStr.startsWith("variant") || attStr === "word" || attStr === "Word") {
                        return null;
                    }
                    const val = word_obj[att];
                    let displayVal = "";

                    if (typeof val === 'string') {
                        displayVal = val;
                    } else if (typeof val === 'object' && val !== null && 'value' in val) {
                        displayVal = val.value as string;
                    }

                    if (!displayVal) return null;

                    return (
                        <div className={classes.wordattandval} key={attStr}>
                            <span className={classes.wordatt}>{capitalize(attStr)}</span>
                            <span>{displayVal}</span>
                        </div>
                    );
                })}
            </Stack>
        );
    };

    useEffect(() => {
        document.title = `Numu Know`;
    }, []);


    const aboutPost = blogPosts.find(post => post.id === 62);

    return (
        <Container size="lg" component="main" className={classes.page}>
            <Stack gap="xl">
                <Box component="section" aria-labelledby="home-hero-title" className={classes.hero}>
                    <Text className={classes.eyebrow} data-home-accent>Welcome</Text>
                    <Title order={1} id="home-hero-title" className={classes.heroTitle}>Pesa mu kemmana!</Title>
                    <div className={classes.heroRule} aria-hidden="true" />
                    <Text className={classes.heroIntro}>
                        Learn the Numu language through interlinear texts and stories.
                    </Text>
                </Box>

                <section aria-labelledby="home-welcome-title" data-home-section="welcome">
                    <Card radius="lg" padding="xl" shadow="sm" withBorder className={classes.card} data-home-card>
                        <div className={classes.cardHeader}>
                            <Text className={classes.eyebrow}>Self-introduction</Text>
                            <Title order={2} id="home-welcome-title" className={classes.cardTitle}>Meet Josh</Title>
                        </div>
                        <div className={classes.welcomeBlock}>
                            <Image
                                src={josue_pic.src}
                                alt={'josue with walker river paiute tribe shirt'}
                                radius="md"
                                className={classes.welcomeBlockImg}
                            />

                            <Box className={classes.welcomeBlockTxt}>
                                {
                                    welcome.data.map((row, index: number) => {
                                        if ('block' in row) {
                                            return (
                                                <Text className={classes.informational} key={index}>
                                                    {row.block.replace("```", "")}
                                                </Text>
                                            );
                                        }
                                        else {
                                            const wordSet = row.words;
                                            return (
                                                <div className={classes.storyline} key={index}>
                                                    <div className={classes.storyOriginal}>
                                                        {
                                                            wordSet.map((ind_word, wordindex: number) => {
                                                                const wordText = typeof ind_word.word === 'object' ? ind_word.word.value : ind_word.word;
                                                                const punctText = typeof ind_word.punctuation === 'object' ? ind_word.punctuation.value : ind_word.punctuation;

                                                                if (wordText) {
                                                                    return (
                                                                        <HoverCard key={index.toString() + wordindex.toString()} width={300} position="top" withArrow arrowSize={12} shadow="md" offset={-5}>
                                                                            <HoverCard.Target>
                                                                                <span className={classes.storyword}>{wordText}</span>
                                                                            </HoverCard.Target>
                                                                            <HoverCard.Dropdown>
                                                                                {getWordAtts(ind_word)}
                                                                            </HoverCard.Dropdown>
                                                                        </HoverCard>
                                                                    );
                                                                }
                                                                else if (punctText) {
                                                                    return (
                                                                        <span key={index.toString() + wordindex.toString()}>{punctText}</span>
                                                                    );
                                                                }
                                                                return null;
                                                            })
                                                        }
                                                    </div>
                                                    <Text className={classes.storyTranslation}>{row.translation}</Text>
                                                </div>
                                            );
                                        }
                                    })
                                }
                            </Box>
                        </div>
                    </Card>
                </section>

                {
                    aboutPost && (
                        <section aria-labelledby="home-about-title" data-home-section="about">
                            <Card radius="lg" padding="xl" shadow="sm" withBorder className={classes.card} data-home-card>
                                <div className={classes.cardHeader}>
                                    <Text className={classes.eyebrow}>About</Text>
                                    <Title order={2} id="home-about-title" className={classes.cardTitle}>{aboutPost.title.rendered}</Title>
                                </div>
                                <div className={classes.welcomeabout}>
                                    <div>{parse(sanitizeHTML(aboutPost.content.rendered))}</div>
                                </div>
                            </Card>
                        </section>
                    )
                }

                <Box component="footer">
                    <Text className={classes.designedby}>The Numu-Know website was designed and developed by Andrew Nelson.</Text>
                </Box>
            </Stack>
        </Container>
    );
}

export default Home;
