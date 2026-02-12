/**
 * VisibilityTracker
 * 
 * Tracks document visibility, window blur/focus, and user inactivity.
 * Accumulates total hidden time and reports durations.
 */

import { LoggerService } from './logger';

const INACTIVITY_THRESHOLD_MS = 60_000; // 60 seconds

type ViolationCallback = (type: string, metadata?: Record<string, any>) => void;

class VisibilityTrackerImpl {
    private onViolation: ViolationCallback | null = null;
    private active = false;

    // Visibility state
    private hiddenSince: number | null = null;
    private totalHiddenMs = 0;
    private hiddenCount = 0;

    // Blur state
    private blurredSince: number | null = null;
    private totalBlurMs = 0;
    private blurCount = 0;

    // Inactivity
    private lastActivityTimestamp = Date.now();
    private inactivityTimer: number | null = null;
    private inactivityCheckInterval: number | null = null;

    // Bound handlers for cleanup
    private boundOnVisibilityChange: (() => void) | null = null;
    private boundOnBlur: (() => void) | null = null;
    private boundOnFocus: (() => void) | null = null;
    private boundOnActivity: (() => void) | null = null;

    init(onViolation: ViolationCallback) {
        // If already active, tear down first to avoid duplicate listeners
        if (this.active) {
            this.destroy();
        }

        this.onViolation = onViolation;
        this.active = true;

        this.boundOnVisibilityChange = this.onVisibilityChange.bind(this);
        this.boundOnBlur = this.onBlur.bind(this);
        this.boundOnFocus = this.onFocus.bind(this);
        this.boundOnActivity = this.onActivity.bind(this);

        document.addEventListener('visibilitychange', this.boundOnVisibilityChange);
        window.addEventListener('blur', this.boundOnBlur);
        window.addEventListener('focus', this.boundOnFocus);

        // Activity listeners for inactivity detection
        document.addEventListener('keydown', this.boundOnActivity);
        document.addEventListener('mousemove', this.boundOnActivity);
        document.addEventListener('click', this.boundOnActivity);
        document.addEventListener('scroll', this.boundOnActivity);

        this.startInactivityCheck();
    }

    private onVisibilityChange() {
        if (document.hidden) {
            this.hiddenSince = performance.now();
            this.hiddenCount += 1;

            LoggerService.log('TAB_SWITCH', {
                direction: 'hidden',
                hiddenCount: this.hiddenCount,
                totalHiddenMs: this.totalHiddenMs,
            });
            this.onViolation?.('tab_switch_hidden', {
                hiddenCount: this.hiddenCount,
                totalHiddenMs: this.totalHiddenMs,
            });
        } else {
            if (this.hiddenSince !== null) {
                const duration = Math.round(performance.now() - this.hiddenSince);
                this.totalHiddenMs += duration;
                this.hiddenSince = null;

                LoggerService.log('TAB_SWITCH', {
                    direction: 'visible',
                    hiddenDurationMs: duration,
                    totalHiddenMs: this.totalHiddenMs,
                    hiddenCount: this.hiddenCount,
                });
            }
        }
    }

    private onBlur() {
        this.blurredSince = performance.now();
        this.blurCount += 1;

        LoggerService.log('WINDOW_BLUR', {
            blurCount: this.blurCount,
            totalBlurMs: this.totalBlurMs,
        });
        this.onViolation?.('window_blur', {
            blurCount: this.blurCount,
        });
    }

    private onFocus() {
        if (this.blurredSince !== null) {
            const duration = Math.round(performance.now() - this.blurredSince);
            this.totalBlurMs += duration;
            this.blurredSince = null;

            LoggerService.log('WINDOW_FOCUS', {
                blurDurationMs: duration,
                totalBlurMs: this.totalBlurMs,
                blurCount: this.blurCount,
            });
        }
        this.onViolation?.('window_focus', {});
    }

    private onActivity() {
        this.lastActivityTimestamp = Date.now();
    }

    private startInactivityCheck() {
        this.inactivityCheckInterval = window.setInterval(() => {
            const idle = Date.now() - this.lastActivityTimestamp;
            if (idle >= INACTIVITY_THRESHOLD_MS) {
                LoggerService.log('INACTIVITY_DURATION_RECORDED', {
                    idleDurationMs: idle,
                });
                // Reset so we don't spam — report once per threshold crossing
                this.lastActivityTimestamp = Date.now();
            }
        }, 10_000); // Check every 10s
    }

    getTotalHiddenTime(): number {
        return this.totalHiddenMs;
    }

    getBlurCount(): number {
        return this.blurCount;
    }

    destroy() {
        if (!this.active) return;
        this.active = false;

        if (this.boundOnVisibilityChange) document.removeEventListener('visibilitychange', this.boundOnVisibilityChange);
        if (this.boundOnBlur) window.removeEventListener('blur', this.boundOnBlur);
        if (this.boundOnFocus) window.removeEventListener('focus', this.boundOnFocus);
        if (this.boundOnActivity) {
            document.removeEventListener('keydown', this.boundOnActivity);
            document.removeEventListener('mousemove', this.boundOnActivity);
            document.removeEventListener('click', this.boundOnActivity);
            document.removeEventListener('scroll', this.boundOnActivity);
        }

        if (this.inactivityTimer) clearTimeout(this.inactivityTimer);
        if (this.inactivityCheckInterval) clearInterval(this.inactivityCheckInterval);

        this.onViolation = null;
    }
}

export const VisibilityTracker = new VisibilityTrackerImpl();
