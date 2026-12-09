'use client';

import { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type ActionCoordinatorValue = {
    pending: boolean;
    beginAction: () => boolean;
    finishAction: () => void;
};

const ActionCoordinatorContext = createContext<ActionCoordinatorValue | null>(null);

export function ActionProvider({ children }: { children: ReactNode }) {
    const [pending, setPending] = useState(false);
    const locked = useRef(false);

    const beginAction = useCallback(() => {
        if (locked.current) return false;
        locked.current = true;
        setPending(true);
        return true;
    }, []);

    const finishAction = useCallback(() => {
        if (!locked.current) return;
        locked.current = false;
        setPending(false);
    }, []);

    return <ActionCoordinatorContext.Provider value={{ pending, beginAction, finishAction }}>
        {children}
    </ActionCoordinatorContext.Provider>;
}

export function useActionCoordinator() {
    const coordinator = useContext(ActionCoordinatorContext);
    if (!coordinator) throw new Error('Action coordinator is missing from the application.');
    return coordinator;
}
