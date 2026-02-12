/**
 * DevToolsDetector
 *
 * Heuristic-based DevTools detection using multiple strategies.
 * NOT foolproof — focuses on logging suspicion rather than claiming certainty.
 */

import { LoggerService } from './logger';

type ViolationCallback = (type: string, metadata?: Record<string, any>) => void;

const CHECK_INTERVAL_MS = 3_000;
const SIZE_THRESHOLD = 160;
const DEBUGGER_PAUSE_THRESHOLD_MS = 100;
const DEDUP_WINDOW_MS = 10_000; // Suppress same detection type within this window

class DevToolsDetectorImpl {
    private onViolation: ViolationCallback | null = null;
    private active = false;
    private checkTimer: number | null = null;
    private lastDetections: Map<string, number> = new Map(); // type → last timestamp

    init(onViolation: ViolationCallback) {
        // If already active, tear down first to avoid duplicate timers
        if (this.active) {
            this.destroy();
        }

        this.onViolation = onViolation;
        this.active = true;

        this.checkTimer = window.setInterval(() => {
            this.checkWindowSize();
            this.checkDebuggerTiming();
        }, CHECK_INTERVAL_MS);
    }

    /**
     * Strategy 1: Window size anomaly.
     * When DevTools is docked, outerWidth - innerWidth (or height) increases significantly.
     */
    private checkWindowSize() {
        const diffW = window.outerWidth - window.innerWidth;
        const diffH = window.outerHeight - window.innerHeight;

        if (diffW > SIZE_THRESHOLD || diffH > SIZE_THRESHOLD) {
            this.report('DEVTOOLS_SUSPECTED', {
                strategy: 'window_size',
                diffW,
                diffH,
                threshold: SIZE_THRESHOLD,
            });
        }
    }

    /**
     * Strategy 2: Debugger timing trick.
     * If DevTools is open with the debugger tab, placing a `debugger` statement
     * will cause a measurable pause (>100ms) in execution.
     */
    private checkDebuggerTiming() {
        const before = performance.now();

        // This statement pauses execution if DevTools debugger tab is active
        // eslint-disable-next-line no-debugger
        (function () { }).constructor('debugger')();

        const after = performance.now();
        const elapsed = after - before;

        if (elapsed > DEBUGGER_PAUSE_THRESHOLD_MS) {
            this.report('DEBUGGER_PAUSE_DETECTED', {
                strategy: 'debugger_timing',
                pauseDurationMs: Math.round(elapsed),
                threshold: DEBUGGER_PAUSE_THRESHOLD_MS,
            });
        }
    }

    /**
     * Report with deduplication — suppress the same detection type within DEDUP_WINDOW_MS.
     */
    private report(type: string, metadata: Record<string, any>) {
        const now = Date.now();
        const lastTime = this.lastDetections.get(type) || 0;

        if (now - lastTime < DEDUP_WINDOW_MS) return; // Deduplicate

        this.lastDetections.set(type, now);
        LoggerService.log(type, metadata);
        this.onViolation?.('devtools_suspected', { detectionType: type, ...metadata });
    }

    destroy() {
        if (!this.active) return;
        this.active = false;
        if (this.checkTimer) clearInterval(this.checkTimer);
        this.lastDetections.clear();
        this.onViolation = null;
    }
}

export const DevToolsDetector = new DevToolsDetectorImpl();
