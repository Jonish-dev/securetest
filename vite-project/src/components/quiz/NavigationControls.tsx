import React from 'react';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { nextQuestion, prevQuestion, requestSubmit, clearWarning } from '../../modules/quiz/quizSlice';

/**
 * NavigationControls — Previous / Next / Submit buttons.
 * - "Next" is disabled if required question is unanswered.
 * - On last question, "Next" is replaced by "Submit Exam".
 * - Shows validation warning inline.
 */
export const NavigationControls: React.FC = () => {
    const dispatch = useAppDispatch();
    const { currentQuestionIndex, questions, isSubmitted, validationWarning } =
        useAppSelector((state) => state.quiz);

    const isFirst = currentQuestionIndex === 0;
    const isLast = currentQuestionIndex === questions.length - 1;

    const handlePrev = () => {
        dispatch(clearWarning());
        dispatch(prevQuestion());
    };

    const handleNext = () => {
        dispatch(nextQuestion());
    };

    const handleSubmit = () => {
        dispatch(requestSubmit());
    };

    if (isSubmitted) return null;

    return (
        <div className="quiz-nav">
            {/* Validation warning */}
            {validationWarning && (
                <div className="quiz-nav__warning" role="alert">
                    <svg className="quiz-nav__warning-icon" viewBox="0 0 20 20" fill="currentColor" width="16" height="16">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {validationWarning}
                </div>
            )}

            <div className="quiz-nav__buttons">
                {/* Previous */}
                <button
                    className="quiz-nav__btn quiz-nav__btn--secondary"
                    onClick={handlePrev}
                    disabled={isFirst}
                    type="button"
                >
                    ← Previous
                </button>

                {/* Next or Submit */}
                {isLast ? (
                    <button
                        className="quiz-nav__btn quiz-nav__btn--submit"
                        onClick={handleSubmit}
                        type="button"
                    >
                        Submit Exam
                    </button>
                ) : (
                    <button
                        className="quiz-nav__btn quiz-nav__btn--primary"
                        onClick={handleNext}
                        type="button"
                    >
                        Next →
                    </button>
                )}
            </div>
        </div>
    );
};
