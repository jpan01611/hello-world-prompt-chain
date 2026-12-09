'use client';

import Link from 'next/link';
import { useTransition } from 'react';

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    const [pending, startTransition] = useTransition();

    return <main className="center-page">
        <section className="auth-card">
            <p className="eyebrow">Prompt Chain Studio</p>
            <h1>We hit a problem</h1>
            <p className="action-error" role="alert">This page could not finish loading. Your work may not have been saved. Try again or return to the workspace.</p>
            <button type="button" disabled={pending} onClick={() => startTransition(() => reset())}>{pending ? 'Retrying...' : 'Try again'}</button>
            <Link className="secondary button-link" href="/chains">Return to workspace</Link>
        </section>
    </main>;
}
