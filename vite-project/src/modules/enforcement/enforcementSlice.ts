import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { LoggerService } from '../../services/logger';

interface EnforcementState {
    violationCount: number;
    violationScore: number;
    lastViolation: string | null;
    currentWarning: {
        type: string;
        message: string;
        isModal: boolean;
    } | null;
    isLocked: boolean;
    /** Terminal state — exam is permanently terminated due to excessive violations */
    isRedFlagged: boolean;
    /** Current escalation level */
    escalationLevel: 'none' | 'warning' | 'final_warning' | 'locked';
    /** Accumulated fullscreen exit count */
    fullscreenExitCount: number;
    /** Accumulated total hidden duration (ms) */
    totalHiddenDurationMs: number;
}

const RED_FLAG_THRESHOLD = 10;
const WARNING_THRESHOLD = 3;
const FINAL_WARNING_THRESHOLD = 6;

// Volatile state — reset on reload. Server holds the truth via audit logs.
const initialState: EnforcementState = {
    violationCount: 0,
    violationScore: 0,
    lastViolation: null,
    currentWarning: null,
    isLocked: false, // If resumed, status comes from attemptSlice, not here
    isRedFlagged: false,
    escalationLevel: 'none',
    fullscreenExitCount: 0,
    totalHiddenDurationMs: 0,
};

/** Calculate points for a violation type */
const getViolationPoints = (type: string): number => {
    switch (type) {
        case 'tab_switch_hidden': return 1;
        case 'window_blur': return 0; // Logged, not scored (too noisy)
        case 'window_focus': return 0;
        case 'fullscreen_exit': return 2;
        case 'copy_attempt':
        case 'paste_attempt':
        case 'cut_attempt':
        case 'select_all_attempt':
        case 'right_click_attempt': return 1;
        case 'devtools_suspected':
        case 'devtools_shortcut': return 5;
        case 'multiple_tabs_active':
        case 'TAB_TAKEOVER_ATTEMPT': return 5;
        case 'print_attempt': return 3;
        case 'screenshot_suspected': return 3;
        case 'tab_switch_shortcut': return 1;
        case 'hard_refresh_attempt': return 1;
        case 'network_offline': return 0; // Log only
        case 'offline_duration_exceeded': return 2;
        case 'clock_manipulation': return 5;
        case 'timer_desync': return 3;
        default: return 0;
    }
};

const enforcementSlice = createSlice({
    name: 'enforcement',
    initialState,
    reducers: {
        recordViolation(state, action: PayloadAction<{ type: string; metadata?: any }>) {
            // If already red-flagged, ignore further violations
            if (state.isRedFlagged) return;

            state.violationCount += 1;
            state.lastViolation = action.payload.type;

            const points = getViolationPoints(action.payload.type);
            const previousScore = state.violationScore;
            state.violationScore = previousScore + points;

            // Log violation
            LoggerService.log('violation_detected', {
                type: action.payload.type,
                count: state.violationCount,
                points,
                ...action.payload.metadata,
            });

            // Log score update
            if (points > 0) {
                LoggerService.log('VIOLATION_SCORE_UPDATED', {
                    previousScore,
                    newScore: state.violationScore,
                    pointsAdded: points,
                    triggeringViolation: action.payload.type,
                    threshold: RED_FLAG_THRESHOLD,
                });
            }

            // Track fullscreen exits
            if (action.payload.type === 'fullscreen_exit') {
                state.fullscreenExitCount += 1;
                LoggerService.log('FULLSCREEN_VIOLATION_COUNT', {
                    count: state.fullscreenExitCount,
                });
            }

            // ─── RED FLAG: Immediate Termination ──────────────────
            if (state.violationScore >= RED_FLAG_THRESHOLD) {
                state.isRedFlagged = true;
                state.isLocked = true;
                state.escalationLevel = 'locked';
                state.currentWarning = {
                    type: 'red_flag',
                    message: 'Your exam has been terminated due to repeated security violations.',
                    isModal: true,
                };

                LoggerService.log('ESCALATION_TRIGGERED', {
                    level: 'LOCKED',
                    score: state.violationScore,
                    threshold: RED_FLAG_THRESHOLD,
                });
                LoggerService.log('ATTEMPT_LOCKED_DUE_TO_VIOLATION', {
                    finalScore: state.violationScore,
                    totalViolations: state.violationCount,
                    triggeringViolation: action.payload.type,
                });

                return;
            }

            // ─── Escalation Checks ───────────────────────────────
            const prevLevel = state.escalationLevel;

            if (state.violationScore >= FINAL_WARNING_THRESHOLD && prevLevel !== 'final_warning' && prevLevel !== 'locked') {
                state.escalationLevel = 'final_warning';
                LoggerService.log('ESCALATION_TRIGGERED', {
                    level: 'FINAL_WARNING',
                    score: state.violationScore,
                    threshold: FINAL_WARNING_THRESHOLD,
                });
            } else if (state.violationScore >= WARNING_THRESHOLD && prevLevel === 'none') {
                state.escalationLevel = 'warning';
                LoggerService.log('ESCALATION_TRIGGERED', {
                    level: 'WARNING',
                    score: state.violationScore,
                    threshold: WARNING_THRESHOLD,
                });
            }

            // ─── Warning Messages ────────────────────────────────
            let message = 'Notice: Security check.';
            let isModal = false;

            if (state.escalationLevel === 'final_warning') {
                message = 'Final Warning: Multiple violations detected. Further violations will terminate the exam.';
                isModal = true;
            } else if (state.escalationLevel === 'warning') {
                message = 'Warning: Unusual activity detected. Please stay focused.';
                isModal = false;
            } else if (points > 0) {
                message = 'Please avoid interruptions.';
            }

            // Fullscreen exit always shows a blocking modal until re-entered
            if (action.payload.type === 'fullscreen_exit') {
                isModal = true;
                message = `Violation recorded. You must return to fullscreen to continue. (Score: ${state.violationScore}/${RED_FLAG_THRESHOLD})`;
            }

            if (points > 0 || isModal) {
                state.currentWarning = {
                    type: action.payload.type,
                    message,
                    isModal,
                };
            }
        },

        /** Track accumulated hidden time (called from VisibilityTracker) */
        updateHiddenDuration(state, action: PayloadAction<number>) {
            state.totalHiddenDurationMs = action.payload;
        },

        dismissWarning(state) {
            if (state.isRedFlagged) return;
            state.currentWarning = null;
        },

        unlockAssessment(state) {
            if (state.isRedFlagged) return;
            state.isLocked = false;
        },
    },
});

export const { recordViolation, updateHiddenDuration, dismissWarning, unlockAssessment } = enforcementSlice.actions;
export default enforcementSlice.reducer;
