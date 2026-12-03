import Link from 'next/link';

export default function MainLogo({ className }: { className?: string }) {
    return (
        <Link href="/" id="site-title" className={className}>Numu-Know</Link>
    );
}
