import { Center, Loader } from '@mantine/core';

/** Full-height spinner for route and dynamic-import loading states. */
export default function PageLoader() {
    return (
        <Center mih="60vh" w="100%">
            <Loader size="xl" aria-label="Loading" />
        </Center>
    );
}
