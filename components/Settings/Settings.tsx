'use client';

import { Card, Container, Stack, Text } from '@mantine/core';
import PageHeader from '@/components/Layout/PageHeader';
import layout from '@/components/Layout/Layout.module.css';

function Settings() {
    return (
        <Container size="lg" component="main" className={layout.page}>
            <Stack gap="xl">
                <PageHeader eyebrow="Your account" title="Settings" />
                <Card padding="xl">
                    <Stack gap="md" align="center">
                        <Text size="lg" ta="center">Signed-in users can manage notification settings from the account menu at the top right of every page.</Text>
                    </Stack>
                </Card>
            </Stack>
        </Container>
    );
}

export default Settings;
