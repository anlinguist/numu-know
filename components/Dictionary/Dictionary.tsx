'use client';

import { Card, Container, Stack, Text, Button } from '@mantine/core';
import Link from 'next/link';
import PageHeader from '@/components/Layout/PageHeader';
import layout from '@/components/Layout/Layout.module.css';

function Dictionary() {
    return (
        <Container size="lg" component="main" className={layout.page}>
            <Stack gap="xl">
                <PageHeader eyebrow="Numu Know" title="Dictionary" />
                <Card padding="xl">
                    <Stack gap="md" align="center">
                        <Text size="lg" ta="center">The dictionary is still being built. Until it&apos;s ready, you can look up words by hovering over them in the stories.</Text>
                        <Button component={Link} href="/stories" size="lg">Read the stories</Button>
                    </Stack>
                </Card>
            </Stack>
        </Container>
    );
}

export default Dictionary;
