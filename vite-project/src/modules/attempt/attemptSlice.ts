import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { apiSlice } from '../../store/apiSlice';
import { StorageService } from '../../services/storage';
import { LoggerService } from '../../services/logger';

export type AttemptStatus =
    | 'idle'
    | 'initializing'
    | 'active'
    | 'warning'
    | 'locked'
    | 'submitted'
    | 'expired'
    | 'error';

interface AttemptState {
    attemptId: string | null;
    status: AttemptStatus;
    config: {
        durationMinutes: number;
        warningsEnabled: boolean;
    } | null;
    serverStartTime: string | null; // ISO string
    error: string | null;
}

const STORAGE_KEY_ID = 'attemptId';

// We only restore the ID to allow resuming. Status is fetched from server.
const initialState: AttemptState = {
    attemptId: StorageService.getItem<string>(STORAGE_KEY_ID),
    status: 'idle',
    config: null,
    serverStartTime: null,
    error: null,
};

const attemptSlice = createSlice({
    name: 'attempt',
    initialState,
    reducers: {
        setAttemptStatus(state, action: PayloadAction<AttemptStatus>) {
            state.status = action.payload;

            // If locked or submitted, stop logging
            if (state.status === 'locked' || state.status === 'submitted' || state.status === 'expired') {
                LoggerService.lock();
            }
        },
        resetAttempt() {
            StorageService.removeItem(STORAGE_KEY_ID);
            return {
                ...initialState,
                attemptId: null,
            };
        }
    },
    extraReducers: (builder) => {
        builder
            // Start/Resume Attempt
            .addMatcher(apiSlice.endpoints.startAttempt.matchPending, (state) => {
                state.status = 'initializing';
                state.error = null;
            })
            .addMatcher(apiSlice.endpoints.startAttempt.matchFulfilled, (state, action) => {
                state.status = 'active';
                state.attemptId = action.payload.attemptId;
                state.serverStartTime = action.payload.serverStartTime;
                state.config = {
                    durationMinutes: action.payload.durationMinutes,
                    warningsEnabled: true
                };
                LoggerService.setAttemptId(action.payload.attemptId);
            })
            .addMatcher(apiSlice.endpoints.startAttempt.matchRejected, (state, action) => {
                state.status = 'error';
                state.error = action.error.message || 'Failed to initialize attempt';
            })
            // Status Check
            .addMatcher(apiSlice.endpoints.getAttemptStatus.matchFulfilled, (state, action) => {
                state.status = action.payload.status;
                // We could also sync time/remainingSeconds here if we wanted, 
                // but useSecureTimer handles that via syncTime endpoint.
            })
            // Submit Attempt
            .addMatcher(apiSlice.endpoints.submitAttempt.matchFulfilled, (state) => {
                state.status = 'submitted';
                LoggerService.lock();
                StorageService.removeItem(STORAGE_KEY_ID);
            });
    },
});

export const { setAttemptStatus, resetAttempt } = attemptSlice.actions;
export default attemptSlice.reducer;

