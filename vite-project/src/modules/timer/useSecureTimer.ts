import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { initializeTimer, setServerOffset, tick, forceExpire, recordDesync } from './timerSlice';
import { apiSlice } from '../../store/apiSlice';
// submitAttempt thunk is removed, we use apiSlice directly
import { LoggerService } from '../../services/logger';
import { recordViolation } from '../enforcement/enforcementSlice';

const SYNC_INTERVAL_MS = 30_000;       // Re-sync every 30s
const CLOCK_DRIFT_THRESHOLD_MS = 5_000; // 5s drift = suspicious

export const useSecureTimer = () => {
    const dispatch = useAppDispatch();
    const { config, serverStartTime, status, attemptId } = useAppSelector((state) => state.attempt);
    const { remainingSeconds, isExpired } = useAppSelector((state) => state.timer);

    // Refs for Monotonic Time Tracking
    const animationFrameRef = useRef<number | null>(null);
    const lastTickTimeRef = useRef<number>(performance.now());
    const offsetRef = useRef<number>(0);
    const lastMonotonicSyncRef = useRef<number>(performance.now());
    const lastDateNowAtSyncRef = useRef<number>(Date.now());

    // Initial Sync and Setup
    useEffect(() => {
        if (status === 'active' && config && serverStartTime) {
            dispatch(initializeTimer({
                serverStartTime,
                durationMinutes: config.durationMinutes,
            }));

            const syncTime = async () => {
                try {
                    const monoStart = performance.now();
                    // Use RTK Query initiate to fetch time
                    // forceRefetch ensures we hit the server
                    const result = await dispatch(apiSlice.endpoints.syncTime.initiate(undefined, { forceRefetch: true })).unwrap();

                    const monoEnd = performance.now();
                    const dateEnd = Date.now();
                    const latency = (monoEnd - monoStart) / 2;

                    const serverTimeEpoch = new Date(result.serverTime).getTime();
                    const offset = (serverTimeEpoch + latency) - monoEnd;

                    dispatch(setServerOffset(offset));
                    offsetRef.current = offset;

                    // ─── Clock Drift Detection ───────────────────────
                    // Compare monotonic elapsed vs Date.now() elapsed since last sync
                    const monoElapsed = monoEnd - lastMonotonicSyncRef.current;
                    const dateElapsed = dateEnd - lastDateNowAtSyncRef.current;
                    const drift = Math.abs(monoElapsed - dateElapsed);

                    if (drift > CLOCK_DRIFT_THRESHOLD_MS && lastMonotonicSyncRef.current !== monoStart) {
                        // System clock changed significantly between syncs
                        LoggerService.log('CLOCK_MANIPULATION_SUSPECTED', {
                            monoElapsedMs: Math.round(monoElapsed),
                            dateElapsedMs: Math.round(dateElapsed),
                            driftMs: Math.round(drift),
                            threshold: CLOCK_DRIFT_THRESHOLD_MS,
                        });
                        dispatch(recordDesync(Math.round(drift)));
                        dispatch(recordViolation({
                            type: 'clock_manipulation',
                            metadata: { driftMs: Math.round(drift) },
                        }));
                    }

                    lastMonotonicSyncRef.current = monoEnd;
                    lastDateNowAtSyncRef.current = dateEnd;

                    LoggerService.log('timer_synced', { offset, latency, drift: Math.round(drift) });
                } catch (e) {
                    console.error('Time sync failed, using reliable fallback');
                }
            };
            syncTime();

            const syncInterval = setInterval(syncTime, SYNC_INTERVAL_MS);
            return () => clearInterval(syncInterval);
        }
    }, [status, config, serverStartTime, dispatch]);

    // Secure Timer Loop
    useEffect(() => {
        if (status !== 'active') return;

        const animate = (time: number) => {
            if (time - lastTickTimeRef.current >= 1000) {
                const currentServerTime = performance.now() + offsetRef.current;
                dispatch(tick(currentServerTime));
                lastTickTimeRef.current = time;
            }
            animationFrameRef.current = requestAnimationFrame(animate);
        };
        animationFrameRef.current = requestAnimationFrame(animate);

        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [status, dispatch]);

    // Expiry Check
    useEffect(() => {
        if (isExpired && status === 'active') {
            LoggerService.log('timer_expired');
            if (attemptId) {
                // Call submit API
                dispatch(apiSlice.endpoints.submitAttempt.initiate({ attemptId }));
            }
            dispatch(forceExpire());
        }
    }, [isExpired, status, dispatch, attemptId]);

    return { remainingSeconds, isExpired };
};
