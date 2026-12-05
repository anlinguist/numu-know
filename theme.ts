'use client';

import { Card, createTheme, rem } from '@mantine/core';

export const theme = createTheme({
    // Clay is the app's single accent. Shade 7 keeps white text on filled controls and
    // clay text on light backgrounds above 4.5:1; dark mode text uses shade 4.
    primaryColor: 'clay',
    primaryShade: { light: 7, dark: 7 },
    defaultRadius: 'md',
    colors: {
        // Override default 'dark' colors with neutral grays to remove blue tint
        // These are standard grays. You can adjust the hex codes for "very dark gray" preference.
        dark: [
            '#C1C2C5',
            '#A6A7AB',
            '#909296',
            '#5C5F66',
            '#373A40',
            '#2C2E33',
            '#25262B',
            '#1C1C1C', // 7 - Darker background
            '#141414', // 8 - Even darker
            '#0d0d0d', // 9 - Almost black
        ],
        // Warm terracotta accent. Shade 7 on light backgrounds and shade 4 on dark backgrounds keep text contrast above 4.5:1.
        clay: [
            '#fdf3ef',
            '#f8e4db',
            '#f0c6b4',
            '#e8a689',
            '#e08a65',
            '#d9774d',
            '#c4643b',
            '#a4502c',
            '#853f22',
            '#663019',
        ],
    },
    components: {
        // Every card in the app shares the home page's card look.
        Card: Card.extend({
            defaultProps: {
                radius: 'lg',
                shadow: 'sm',
                withBorder: true,
            },
        }),
    },
    // Ensure the body background uses the very dark gray (index 7 or 8)
    other: {
        // Custom properties if needed
    },
});
