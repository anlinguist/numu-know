'use client';

import React, { useEffect, useState } from 'react'
import { Loader, Card, Text, Modal, AspectRatio, Container, Stack, SimpleGrid, Title, Image, Center } from '@mantine/core';
import { collection, getDocs } from 'firebase/firestore';
import { fbfsdb } from '@/lib/firebase';
import Link from 'next/link';
import type { BlogPost } from '@/types/story';

import PageHeader from '@/components/Layout/PageHeader';
import layout from '@/components/Layout/Layout.module.css';
import classes from './Learn.module.css';

// YouTube video ids are 11 characters from [A-Za-z0-9_-].
const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const isValidYouTubeId = (id: string | null | undefined): id is string =>
    typeof id === 'string' && YOUTUBE_ID_PATTERN.test(id);

interface YouTubeVideo {
    vid_id: string;
    vid_description: string;
    vid_title: string;
    vid_publishDate: string;
    vid_image: string;
    publish_date: string; // Firebase field name
}

interface LearningMaterials {
    youtube: YouTubeVideo[];
    blog: BlogPost[];
    tiktok: unknown[];
    instagram: unknown[];
}

interface LearnProps {
    /** null while the posts are loading */
    blogPosts: BlogPost[] | null;
}

export default function Learn({ blogPosts }: LearnProps) {
    const [learningMaterials, setLearningMaterials] = useState<LearningMaterials>({
        youtube: [],
        blog: [],
        tiktok: [],
        instagram: []
    })
    const [isOpen, setOpen] = useState(false)
    const [selectedVid, setSelectedVid] = useState<string | null>(null)
    const [loading, setLoading] = useState(true);

    const selectedVidTitle = learningMaterials.youtube.find((v) => v.vid_id === selectedVid)?.vid_title || 'YouTube video'

    const openYTModal = (vid_id: string) => {
        if (!isValidYouTubeId(vid_id)) {
            return
        }
        setSelectedVid(vid_id)
        setOpen(true)
    }

    useEffect(() => {
        document.title = `Numu Know - Learn`

        // get data directly from firebase
        const getLearningMaterialsYT = async () => {
            let allYTvids = await getDocs(collection(fbfsdb, `ytvids`));
            let ytvidsArr: YouTubeVideo[] = []
            allYTvids.forEach((video) => {
                // Skip videos whose id isn't a valid YouTube id; they can't be embedded.
                if (!isValidYouTubeId(video.id)) {
                    return;
                }
                let video_data = video.data();
                let docData: YouTubeVideo = {
                    "vid_id": video.id,
                    "vid_description": video_data['description'],
                    "vid_title": video_data['title'],
                    "vid_publishDate": video_data['publish_date'],
                    "vid_image": video_data['image'],
                    "publish_date": video_data['publish_date']
                }

                ytvidsArr.push(docData)
            });

            ytvidsArr.sort(function (a, b) {
                return new Date(b.publish_date).getTime() - new Date(a.publish_date).getTime();
            });

            setLearningMaterials(prev => ({
                ...prev,
                youtube: ytvidsArr
            }))
            setLoading(false)
        }

        getLearningMaterialsYT().catch(() => {
            // YouTube videos are optional content; show the empty state instead of a spinner.
            setLoading(false)
        });
    }, [])

    const visiblePosts = (blogPosts ?? []).filter((item) => !item.tags?.includes(759719916));

    return (
        <Container size="lg" component="main" className={layout.page}>
            <Stack gap="xl">
                <PageHeader
                    eyebrow="Learn"
                    title="Learning resources"
                    description="Read blog posts and watch videos about the Numu language."
                />

                <section aria-labelledby="learn-blog-title">
                    <div className={layout.sectionHeader}>
                        <Text className={layout.eyebrow}>Read</Text>
                        <Title order={2} id="learn-blog-title" className={layout.sectionTitle}>Blog posts</Title>
                    </div>
                    {blogPosts === null ? (
                        <Center py="xl"><Loader aria-label="Loading blog posts" /></Center>
                    ) : visiblePosts.length === 0 ? (
                        <Card padding="xl">
                            <Text className={layout.emptyState}>No blog posts to show right now.</Text>
                        </Card>
                    ) : (
                        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
                            {visiblePosts.map((item) => (
                                <Card key={item.id} component={Link} href={`/learn/${item.slug}`} padding="lg" className={classes.linkCard}>
                                    <Text fw={600} size="lg" lineClamp={2}>
                                        {item.title.rendered}
                                    </Text>
                                    <Text size="sm" mt="xs" className={classes.cardCta}>
                                        Read this article
                                    </Text>
                                </Card>
                            ))}
                        </SimpleGrid>
                    )}
                </section>

                <section aria-labelledby="learn-videos-title">
                    <Modal
                        opened={isOpen && isValidYouTubeId(selectedVid)}
                        onClose={() => setOpen(false)}
                        title={selectedVidTitle}
                        size="xl"
                        centered
                    >
                        {isValidYouTubeId(selectedVid) &&
                            <AspectRatio ratio={16 / 9}>
                                <iframe
                                    src={`https://www.youtube-nocookie.com/embed/${selectedVid}?autoplay=1&rel=0`}
                                    title={selectedVidTitle}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    style={{ border: 0 }}
                                />
                            </AspectRatio>
                        }
                    </Modal>
                    <div className={layout.sectionHeader}>
                        <Text className={layout.eyebrow}>Watch</Text>
                        <Title order={2} id="learn-videos-title" className={layout.sectionTitle}>YouTube videos</Title>
                    </div>
                    {loading ? (
                        <Center py="xl"><Loader aria-label="Loading videos" /></Center>
                    ) : learningMaterials.youtube.length === 0 ? (
                        <Card padding="xl">
                            <Text className={layout.emptyState}>No videos to show right now.</Text>
                        </Card>
                    ) : (
                        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
                            {learningMaterials.youtube.map((item: YouTubeVideo) => (
                                <Card
                                    key={item.vid_id}
                                    component="button"
                                    type="button"
                                    padding="lg"
                                    className={classes.linkCard}
                                    onClick={() => openYTModal(item.vid_id)}
                                >
                                    <Card.Section>
                                        <Image src={item.vid_image} alt="" referrerPolicy="no-referrer" h={170} fit="cover" />
                                    </Card.Section>
                                    <Text fw={600} size="lg" mt="md" lineClamp={2}>{item.vid_title}</Text>
                                    <Text size="sm" mt="xs" className={classes.videoDescription}>{item.vid_description}</Text>
                                </Card>
                            ))}
                        </SimpleGrid>
                    )}
                </section>
            </Stack>
        </Container>
    )
}
