/*
 * Rest context to enable a client application to interact with a REST API.
 */
import React, { createContext, useContext, useState, useRef } from 'react';
import axios, { type AxiosRequestHeaders } from 'axios';

interface RestApiResponse<T = unknown> {
    data?: T;
    error?: unknown;
}

interface RestApiContextValue {
    setBaseApiUrl: (url: string) => void;
    setApiHeaders: (headers: Record<string, string>) => void;
    get: <T = unknown>(endpoint: string) => Promise<RestApiResponse<T>>;
    post: <T = unknown>(endpoint: string, data?: unknown) => Promise<RestApiResponse<T>>;
    validateSession: () => Promise<RestApiResponse>;
}

const RestApiContext = createContext<RestApiContextValue | undefined>(undefined);

export const RestApiContextProvider = ({ baseUrl: initialBaseUrl, children }: { baseUrl?: string; children: React.ReactNode }) => {
    const [baseUrl, setBaseUrl] = useState<string>(initialBaseUrl || '');
    const baseUrlRef = useRef<string>(initialBaseUrl || '');

    const [headers, setHeaders] = useState<Record<string, string>>({});
    const headersRef = useRef<Record<string, string>>(headers);

    const setBaseApiUrl = (url: string): void => {
        setBaseUrl(url);
        baseUrlRef.current = url;
    };

    const setApiHeaders = (newHeaders: Record<string, string>): void => {
        setHeaders(newHeaders);
        headersRef.current = newHeaders;
    };

    const get = async <T = unknown,>(endpoint: string): Promise<RestApiResponse<T>> => {
        try {
            const response = await axios.get<T>(
                `${baseUrlRef.current}${endpoint}`,
                { headers: headersRef.current as AxiosRequestHeaders }
            );
            return { data: response.data };
        } catch (error: unknown) {
            return { error };
        }
    };

    const post = async <T = unknown,>(endpoint: string, data?: unknown): Promise<RestApiResponse<T>> => {
        try {
            const response = await axios.post<T>(
                `${baseUrlRef.current}${endpoint}`,
                data,
                { headers: headersRef.current as AxiosRequestHeaders }
            );
            return { data: response.data };
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            console.error('Error making POST request:', message);
            return { error };
        }
    };

    const validateSession = async (): Promise<RestApiResponse> => {
        return await post('/session/validate');
    };

    const value: RestApiContextValue = {
        setBaseApiUrl,
        setApiHeaders,
        get,
        post,
        validateSession,
    };

    return (
        <RestApiContext.Provider value={value}>
            {children}
        </RestApiContext.Provider>
    );
};

export const useRestApiContext = (): RestApiContextValue => {
    const context = useContext(RestApiContext);
    if (!context) {
        throw new Error('useRestApiContext must be used within a RestApiContextProvider');
    }
    return context;
};