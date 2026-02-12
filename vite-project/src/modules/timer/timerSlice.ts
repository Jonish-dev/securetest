import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { LoggerService } from '../../services/logger';

interface TimerState {
    remainingSeconds: number | null;
    serverOffset: number;
    isExpired: boolean;
    targetEndTime: number | null;
    /** Last detected clock drift (ms) — 0 means healthy */
    lastSyncDrift: number;
}

const initialState: TimerState = {
    remainingSeconds: null,
    serverOffset: 0,
    isExpired: false,
    targetEndTime: null,
    lastSyncDrift: 0,
};

const timerSlice = createSlice({
    name: 'timer',
    initialState,
    reducers: {
        initializeTimer(state, action: PayloadAction<{ serverStartTime: string; durationMinutes: number }>) {
            const { serverStartTime, durationMinutes } = action.payload;
            const startTimestamp = new Date(serverStartTime).getTime();
            const durationMs = durationMinutes * 60 * 1000;
            state.targetEndTime = startTimestamp + durationMs;
        },

        setServerOffset(state, action: PayloadAction<number>) {
            state.serverOffset = action.payload;
        },

        tick(state, action: PayloadAction<number | undefined>) {
            if (!state.targetEndTime) return;

            const currentServerTime = action.payload ?? (Date.now() + state.serverOffset);
            const remaining = Math.max(0, Math.ceil((state.targetEndTime - currentServerTime) / 1000));

            // Detect negative / anomalous remaining values before clamping
            const rawRemaining = (state.targetEndTime - currentServerTime) / 1000;
            if (rawRemaining < -10 && !state.isExpired) {
                // Time went significantly past end — possible desync
                LoggerService.log('TIMER_DESYNC_DETECTED', {
                    rawRemainingSeconds: Math.round(rawRemaining),
                    targetEndTime: state.targetEndTime,
                    currentServerTime: Math.round(currentServerTime),
                });
            }

            state.remainingSeconds = remaining;
            state.isExpired = remaining <= 0;
        },

        /** Record a detected clock drift for audit trail */
        recordDesync(state, action: PayloadAction<number>) {
            state.lastSyncDrift = action.payload;
        },

        forceExpire(state) {
            state.remainingSeconds = 0;
            state.isExpired = true;
        },
    },
});

export const { initializeTimer, setServerOffset, tick, recordDesync, forceExpire } = timerSlice.actions;
export default timerSlice.reducer;
