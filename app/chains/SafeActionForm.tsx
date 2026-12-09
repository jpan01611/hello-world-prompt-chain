'use client';

import { createContext, useContext, useState, useTransition } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useActionCoordinator } from './ActionCoordinator';

const FormPendingContext = createContext(false);

type SafeActionFormProps = {
    action: (formData: FormData) => void | { error: string } | Promise<void | { error: string }>;
    children: ReactNode;
    className?: string;
    confirmMessage?: string;
    onSuccess?: () => void;
    validate?: (formData: FormData) => string | null;
};

export default function SafeActionForm({ action, children, className, confirmMessage, onSuccess, validate }: SafeActionFormProps) {
    const [clientError, setClientError] = useState('');
    const [error, setError] = useState('');
    const [submitting, startTransition] = useTransition();
    const { pending, beginAction, finishAction } = useActionCoordinator();

    function validateSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending || submitting) {
            setError('Another action is still in progress. Please wait for it to finish.');
            return;
        }
        if (confirmMessage && !window.confirm(confirmMessage)) {
            return;
        }
        const formData = new FormData(event.currentTarget);
        const validationError = validate?.(formData) ?? '';
        if (validationError) {
            setClientError(validationError);
            return;
        }
        if (!beginAction()) {
            setError('Another action is still in progress. Please wait for it to finish.');
            return;
        }
        setClientError('');
        setError('');
        startTransition(async () => {
            try {
                const result = await action(formData);
                if (result && typeof result === 'object' && 'error' in result) {
                    setError(result.error);
                    return;
                }
                onSuccess?.();
            } catch (caught) {
                if (typeof caught === 'object' && caught !== null && 'digest' in caught && String(caught.digest).startsWith('NEXT_REDIRECT')) throw caught;
                setError(caught instanceof Error ? caught.message : 'The action failed. Please try again.');
            } finally {
                finishAction();
            }
        });
    }

    return <FormPendingContext.Provider value={submitting}>
        <form className={className} onSubmit={validateSubmit} onChange={(event) => setClientError(validate?.(new FormData(event.currentTarget)) ?? '')} aria-busy={submitting}>
            {children}
            {(clientError || error) && <p className="action-error" role="alert">{clientError || error}</p>}
        </form>
    </FormPendingContext.Provider>;
}

export function SafeSubmitButton({ children, className, pendingLabel, type = 'submit' }: { children: ReactNode; className?: string; pendingLabel?: string; type?: 'button' | 'submit' }) {
    const formPending = useContext(FormPendingContext);
    const { pending: actionPending } = useActionCoordinator();
    return <button type={type} className={className} disabled={actionPending}>{formPending ? pendingLabel ?? 'Working...' : children}</button>;
}
