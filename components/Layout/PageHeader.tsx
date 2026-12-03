import { Box, Text, Title } from '@mantine/core';
import classes from './Layout.module.css';

interface PageHeaderProps {
    /** Short label above the title, shown in the accent colour. */
    eyebrow: string;
    title: string;
    description?: string;
}

/** The page's h1 block, in the same style as the home page hero. */
export default function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
    return (
        <Box className={classes.pageHeader}>
            <Text className={classes.eyebrow} data-accent>{eyebrow}</Text>
            <Title order={1} className={classes.pageTitle}>{title}</Title>
            <div className={classes.rule} aria-hidden="true" />
            {description && <Text className={classes.pageIntro}>{description}</Text>}
        </Box>
    );
}
