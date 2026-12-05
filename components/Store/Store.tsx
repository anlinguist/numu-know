'use client';

import { Card, Container, Stack, Text } from '@mantine/core';
import PageHeader from '@/components/Layout/PageHeader';
import layout from '@/components/Layout/Layout.module.css';

function Store() {
    return (
        <Container size="lg" component="main" className={layout.page}>
            <Stack gap="xl">
                <PageHeader eyebrow="Numu Know" title="Store" />
                <Card padding="xl">
                    <Stack gap="md" align="center">
                        <Text size="lg" ta="center">The store isn&apos;t open yet. Check back soon.</Text>
                    </Stack>
                </Card>
            </Stack>
        </Container>
    );
}

export default Store;
