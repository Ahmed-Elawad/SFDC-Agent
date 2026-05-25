import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { useRestApiContext } from '..';

interface Session {
    isAuthenticated: boolean;
    // add other session fields as needed
    user?: string;
    token?: string;
}

interface SessionContextValue {
    isAuthenticated: boolean | undefined;
    session: Session | null;
    setSession: React.Dispatch<React.SetStateAction<Session | null>>;
    refreshSession: () => Promise<Session | undefined>;
    logOut: () => Promise<void>;
    isLoading: boolean;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export const SessionContextProvider = ({ children }: { children: React.ReactNode }) => {
    const { get, post } = useRestApiContext();
    const [session, setSession] = useState<Session | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const sessionRef = useRef<Session | null>(session);

    useEffect(() => {
        const fetchSession = async () => {
            try {
                setIsLoading(true);
                const response = await post('/session/validate');
                if (response.data) {
                    setSession(response.data);
                    sessionRef.current = response.data;
                }
            } catch (error: unknown) {
                const message = error instanceof Error ? error.message : String(error);
                console.error('Error fetching session:', message);
            } finally {
                setIsLoading(false);
            }
        };
        fetchSession();
    }, [post]);

    const refreshSession = useCallback(async (): Promise<Session | undefined> => {
        try {
            const response = await post('/session/validate');
            if (response.data) {
                setSession(response.data);
                sessionRef.current = response.data;
            }
            return response.data;
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            console.error('Error refreshing session:', message);
        }
    }, [post]);

    const logOut = useCallback(async (): Promise<void> => {
        try {
            await post('/session/deauthenticate');
            setSession(null);
            sessionRef.current = null;
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            console.error('Error during logout:', message);
        }
    }, [post]);

    const value: SessionContextValue = {
        isAuthenticated: session?.isAuthenticated,
        session,
        setSession,
        refreshSession,
        logOut,
        isLoading,
    };

    return (
        <SessionContext.Provider value={value}>
            {children}
        </SessionContext.Provider>
    );
};

export const useSessionContext = (): SessionContextValue => {
    const context = useContext(SessionContext);
    if (!context) {
        throw new Error('useSessionContext must be used within a SessionContextProvider');
    }
    return context;
};