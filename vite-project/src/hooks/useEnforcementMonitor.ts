import { useEffect, useRef, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { recordViolation } from '../modules/enforcement/enforcementSlice';
import { TabGuardService } from '../services/TabGuardService';
import { VisibilityTracker } from '../services/VisibilityTracker';
import { KeyboardGuard } from '../services/KeyboardGuard';
import { DevToolsDetector } from '../services/DevToolsDetector';
import { LoggerService } from '../services/logger';

export const useEnforcementMonitor = () => {
    const dispatch = useAppDispatch();
    const { status } = useAppSelector((state) => state.attempt);
    const { isRedFlagged } = useAppSelector((state) => state.enforcement);

    // Refs for network + fullscreen duration tracking
    const offlineSinceRef = useRef<number | null>(null);
    const fullscreenExitCountRef = useRef(0);

    // ─── Stable callback ref ──────────────────────────────────
    // We store the violation handler in a ref so the services always
    // call the LATEST version without needing to be re-initialized.
    const handleViolationRef = useRef<(type: string, metadata?: any) => void>(() => { });

    // Keep the ref in sync with the latest dispatch / status / isRedFlagged
    const handleViolation = useCallback((type: string, metadata: any = {}) => {
        if ((status === 'active' || status === 'warning') && !isRedFlagged) {
            dispatch(recordViolation({ type, metadata }));
        }
    }, [dispatch, status, isRedFlagged]);

    // Update ref whenever the callback changes
    useEffect(() => {
        handleViolationRef.current = handleViolation;
    }, [handleViolation]);

    // Stable wrapper that reads from ref — passed to services (never changes identity)
    const stableHandleViolation = useCallback((type: string, metadata?: any) => {
        handleViolationRef.current(type, metadata);
    }, []);

    // Determine if guards should be active
    const shouldBeActive = (status === 'active' || status === 'warning') && !isRedFlagged;

    useEffect(() => {
        if (!shouldBeActive) return;

        // ─── 1. Multi-Tab Guard ──────────────────────────────────
        TabGuardService.init(stableHandleViolation);

        // ─── 2. Visibility & Inactivity Tracker ──────────────────
        VisibilityTracker.init(stableHandleViolation);

        // ─── 3. Keyboard Shortcut Guard ──────────────────────────
        KeyboardGuard.init(stableHandleViolation);

        // ─── 4. DevTools Detection ───────────────────────────────
        DevToolsDetector.init(stableHandleViolation);

        // ─── 5. Fullscreen Enforcement ───────────────────────────
        const onFullscreenChange = () => {
            if (!document.fullscreenElement) {
                fullscreenExitCountRef.current += 1;
                LoggerService.log('FULLSCREEN_EXITED', {
                    exitCount: fullscreenExitCountRef.current,
                });
                stableHandleViolation('fullscreen_exit', {
                    exitCount: fullscreenExitCountRef.current,
                });
            } else {
                LoggerService.log('FULLSCREEN_RESTORED', {
                    exitCount: fullscreenExitCountRef.current,
                });
            }
        };
        document.addEventListener('fullscreenchange', onFullscreenChange);

        // ─── 6. Context Menu Block ───────────────────────────────
        const onContextMenu = (e: MouseEvent) => {
            e.preventDefault();
            stableHandleViolation('right_click_attempt');
        };
        document.addEventListener('contextmenu', onContextMenu);

        // ─── 7. Clipboard / Drag / Selection ─────────────────────
        // Now handled entirely inside KeyboardGuard (copy, cut, paste,
        // selectstart, dragstart). No duplicate listeners needed here.

        // ─── 8. Network Monitoring with Duration ─────────────────
        const onOffline = () => {
            offlineSinceRef.current = performance.now();
            LoggerService.log('NETWORK_OFFLINE', {
                timestamp: new Date().toISOString(),
            });
            stableHandleViolation('network_offline');
        };
        const onOnline = () => {
            let offlineDurationMs = 0;
            if (offlineSinceRef.current !== null) {
                offlineDurationMs = Math.round(performance.now() - offlineSinceRef.current);
                offlineSinceRef.current = null;
            }

            LoggerService.log('NETWORK_RESTORED', {
                offlineDurationMs,
            });

            if (offlineDurationMs > 30_000) {
                LoggerService.log('OFFLINE_DURATION_EXCEEDED', {
                    offlineDurationMs,
                    thresholdMs: 30_000,
                });
                stableHandleViolation('offline_duration_exceeded', { offlineDurationMs });
            }

            // Auto-flush queued logs on reconnect
            LoggerService.flush();
        };
        window.addEventListener('offline', onOffline);
        window.addEventListener('online', onOnline);

        // ─── Cleanup ─────────────────────────────────────────────
        return () => {
            TabGuardService.destroy();
            VisibilityTracker.destroy();
            KeyboardGuard.destroy();
            DevToolsDetector.destroy();

            document.removeEventListener('fullscreenchange', onFullscreenChange);
            document.removeEventListener('contextmenu', onContextMenu);
            window.removeEventListener('offline', onOffline);
            window.removeEventListener('online', onOnline);
        };
    }, [shouldBeActive, stableHandleViolation]);
};
