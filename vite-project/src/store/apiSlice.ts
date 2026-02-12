import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { v4 as uuidv4 } from 'uuid';

// Type Definitions
export interface AttemptStartResponse {
    attemptId: string;
    durationMinutes: number;
    serverStartTime: string;
    restored?: boolean;
}

export interface AttemptStatusResponse {
    status: 'active' | 'submitted' | 'expired' | 'locked' | 'error' | 'warning'; // Frontend allows warning
    remainingSeconds: number;
    serverTime: string;
}

export interface LogEvent {
    id: string;
    eventType: string;
    timestamp: string;
    metadata?: any;
}

export const apiSlice = createApi({
    reducerPath: 'api',
    baseQuery: fetchBaseQuery({
        baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
        prepareHeaders: (headers) => {
            // Replay Protection: Unique ID for every request
            headers.set('X-Request-Id', uuidv4());
            return headers;
        },
    }),
    tagTypes: ['Attempt'],
    endpoints: (builder) => ({
        // Start an attempt or resume if ID exists
        startAttempt: builder.mutation<AttemptStartResponse, { resumeAttemptId?: string }>({
            query: (body) => ({
                url: '/attempt/start',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Attempt'],
        }),

        // Get current status
        getAttemptStatus: builder.query<AttemptStatusResponse, string>({
            query: (attemptId) => `/attempt/${attemptId}/status`,
            providesTags: ['Attempt'],
        }),

        // Submit attempt
        submitAttempt: builder.mutation<{ success: boolean; submittedAt: string }, { attemptId: string; answers?: any }>({
            query: ({ attemptId, answers }) => ({
                url: '/attempt/submit',
                method: 'POST',
                body: { attemptId, answers },
            }),
            invalidatesTags: ['Attempt'],
        }),

        // Sync time (no arguments)
        syncTime: builder.query<{ serverTime: string }, void>({
            query: () => '/time-sync',
            // Time sync should not be cached generally, or controlled manually
            keepUnusedDataFor: 0,
        }),

        // Batch Log Events
        logEvents: builder.mutation<{ received: number }, { attemptId: string; events: LogEvent[] }>({
            query: ({ attemptId, events }) => ({
                url: '/events/batch',
                method: 'POST',
                body: { attemptId, events },
            }),
        }),
    }),
});

export const {
    useStartAttemptMutation,
    useGetAttemptStatusQuery,
    useLazyGetAttemptStatusQuery,
    useSubmitAttemptMutation,
    useSyncTimeQuery,
    useLazySyncTimeQuery,
    useLogEventsMutation,
} = apiSlice;
