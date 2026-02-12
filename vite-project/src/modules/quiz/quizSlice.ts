import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { QuizState, QuestionStatus } from './types';
import { QUESTIONS } from './questions';
import { StorageService } from '../../services/storage';
import { LoggerService } from '../../services/logger';

// ─── Persistence Keys ─────────────────────────────────────────
const STORAGE_KEY_ANSWERS = 'quiz:answers';
const STORAGE_KEY_INDEX = 'quiz:currentIndex';
const STORAGE_KEY_STATUSES = 'quiz:statuses';

// ─── Restore from localStorage ────────────────────────────────
const restoredAnswers = StorageService.getItem<Record<string, string>>(STORAGE_KEY_ANSWERS) ?? {};
const restoredIndex = StorageService.getItem<number>(STORAGE_KEY_INDEX) ?? 0;
const restoredStatuses = StorageService.getItem<Record<string, QuestionStatus>>(STORAGE_KEY_STATUSES) ?? {};

// Build initial statuses if not restored
const buildInitialStatuses = (): Record<string, QuestionStatus> => {
    const statuses: Record<string, QuestionStatus> = {};
    QUESTIONS.forEach((q) => {
        statuses[q.id] = restoredStatuses[q.id] ?? (restoredAnswers[q.id] ? 'answered' : 'unanswered');
    });
    return statuses;
};

const initialState: QuizState = {
    questions: QUESTIONS,
    currentQuestionIndex: restoredIndex,
    answers: restoredAnswers,
    questionStatuses: buildInitialStatuses(),
    isSubmitted: false,
    showSubmitModal: false,
    validationWarning: null,
};

// ─── Slice ────────────────────────────────────────────────────
const quizSlice = createSlice({
    name: 'quiz',
    initialState,
    reducers: {
        /** Set the answer for a question. Logs QUESTION_ANSWERED or ANSWER_MODIFIED. */
        setAnswer(state, action: PayloadAction<{ questionId: string; answer: string }>) {
            if (state.isSubmitted) return;

            const { questionId, answer } = action.payload;
            const previousAnswer = state.answers[questionId];
            const isModification = previousAnswer !== undefined && previousAnswer !== answer;

            state.answers[questionId] = answer;
            state.questionStatuses[questionId] = 'answered';
            state.validationWarning = null;

            // Persist
            StorageService.setItem(STORAGE_KEY_ANSWERS, state.answers);
            StorageService.setItem(STORAGE_KEY_STATUSES, state.questionStatuses);

            // Log
            if (isModification) {
                LoggerService.log('ANSWER_MODIFIED', {
                    previousAnswer,
                    newAnswer: answer,
                }, questionId);
            } else {
                LoggerService.log('QUESTION_ANSWERED', {
                    answer,
                }, questionId);
            }
        },

        /** Navigate to the next question. */
        nextQuestion(state) {
            if (state.isSubmitted) return;

            const currentQ = state.questions[state.currentQuestionIndex];

            // Validation: must answer before proceeding if required
            if (currentQ.required && !state.answers[currentQ.id]?.trim()) {
                state.validationWarning = 'Please answer this question before proceeding.';
                LoggerService.log('VALIDATION_BLOCKED', {
                    reason: 'unanswered_required',
                }, currentQ.id);
                return;
            }

            if (state.currentQuestionIndex < state.questions.length - 1) {
                state.currentQuestionIndex += 1;
                state.validationWarning = null;

                StorageService.setItem(STORAGE_KEY_INDEX, state.currentQuestionIndex);

                LoggerService.log('NEXT_CLICKED', {
                    fromIndex: state.currentQuestionIndex - 1,
                    toIndex: state.currentQuestionIndex,
                }, state.questions[state.currentQuestionIndex].id);
            }
        },

        /** Navigate to the previous question. */
        prevQuestion(state) {
            if (state.isSubmitted) return;

            if (state.currentQuestionIndex > 0) {
                state.currentQuestionIndex -= 1;
                state.validationWarning = null;

                StorageService.setItem(STORAGE_KEY_INDEX, state.currentQuestionIndex);

                LoggerService.log('PREVIOUS_CLICKED', {
                    fromIndex: state.currentQuestionIndex + 1,
                    toIndex: state.currentQuestionIndex,
                }, state.questions[state.currentQuestionIndex].id);
            }
        },

        /** Log when a question becomes visible. */
        viewQuestion(state, action: PayloadAction<string>) {
            LoggerService.log('QUESTION_VIEWED', {
                questionIndex: state.currentQuestionIndex,
            }, action.payload);
        },

        /** Show the submit confirmation modal. */
        requestSubmit(state) {
            if (state.isSubmitted) return;

            LoggerService.log('SUBMIT_CLICKED', {
                answeredCount: Object.keys(state.answers).length,
                totalQuestions: state.questions.length,
            });

            state.showSubmitModal = true;
        },

        /** Cancel submission. */
        cancelSubmit(state) {
            state.showSubmitModal = false;
        },

        /** Confirm and lock the exam. */
        confirmSubmit(state) {
            state.isSubmitted = true;
            state.showSubmitModal = false;
            state.validationWarning = null;

            LoggerService.log('EXAM_SUBMITTED', {
                answers: state.answers,
                answeredCount: Object.keys(state.answers).length,
                totalQuestions: state.questions.length,
            });
        },

        /** Force submit (e.g. on timer expiry). */
        forceSubmit(state) {
            state.isSubmitted = true;
            state.showSubmitModal = false;
            state.validationWarning = null;

            LoggerService.log('EXAM_FORCE_SUBMITTED', {
                reason: 'timer_expired',
                answeredCount: Object.keys(state.answers).length,
            });
        },

        /** Clear validation warning. */
        clearWarning(state) {
            state.validationWarning = null;
        },
    },
});

export const {
    setAnswer,
    nextQuestion,
    prevQuestion,
    viewQuestion,
    requestSubmit,
    cancelSubmit,
    confirmSubmit,
    forceSubmit,
    clearWarning,
} = quizSlice.actions;

export default quizSlice.reducer;
