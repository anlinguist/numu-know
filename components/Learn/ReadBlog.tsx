'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, Container, Stack, Text, Title } from '@mantine/core';
import Link from 'next/link';
import PageLoader from '@/components/Layout/PageLoader';
import layout from '@/components/Layout/Layout.module.css';
import parse, { attributesToProps, domToReact, Element, type DOMNode, type HTMLReactParserOptions } from 'html-react-parser';
import { sanitizeHTML } from '@/lib/sanitize';
import type { BlogPost } from '@/types/story';

import classes from './Learn.module.css';

// Wraps each table in a focusable, labelled scroll region so wide tables scroll sideways on phones
// instead of being squeezed to the screen width. The table is rebuilt (not passed back through
// domToReact as a whole) so `replace` doesn't recurse into it forever.
const parseOptions: HTMLReactParserOptions = {
    replace(node) {
        if (node instanceof Element && node.name === 'table') {
            return (
                <div className={classes.tableScroll} role="region" aria-label="Scrollable table" tabIndex={0}>
                    <table {...attributesToProps(node.attribs)}>
                        {domToReact(node.children as DOMNode[], parseOptions)}
                    </table>
                </div>
            );
        }
    },
};

interface ReadBlogProps {
    slug: string;
}

function ReadBlog({ slug }: ReadBlogProps) {
    const [post, setPost] = useState<BlogPost | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchPost = async (): Promise<void> => {
            const response = await fetch(`https://public-api.wordpress.com/wp/v2/sites/sereneanlinguist.wordpress.com/posts?slug=${slug}`);
            const data = await response.json();
            setPost(Array.isArray(data) && data[0] ? data[0] : null);
        };
        fetchPost()
            .catch(() => setPost(null))
            .finally(() => setIsLoading(false));
    }, [slug]);

    const sanitizedContent = useMemo(() => {
        if (!post?.content?.rendered) return '';
        return sanitizeHTML(post.content.rendered);
    }, [post]);

    if (isLoading) {
        return <PageLoader />;
    }

    return (
        <Container size="md" component="main" className={layout.page}>
            <Stack gap="md">
                <Link href="/learn" className={classes.backLink}>← All learning resources</Link>
                <Card component="article" padding="xl" className={classes.blogContainer}>
                    {post ? (
                        <>
                            <Title order={1} className={classes.blogTitle}>{post.title?.rendered}</Title>
                            <div>{parse(sanitizedContent, parseOptions)}</div>
                        </>
                    ) : (
                        <>
                            <Title order={1} className={classes.blogTitle}>Post not found</Title>
                            <Text className={layout.emptyState}>We couldn&apos;t load this post. Please try again later.</Text>
                        </>
                    )}
                </Card>
            </Stack>
        </Container>
    );
}

export default ReadBlog;
