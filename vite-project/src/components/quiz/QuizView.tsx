import React, { useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { setAnswer, viewQuestion, cancelSubmit, confirmSubmit } from '../../modules/quiz/quizSlice';
import { useSubmitAttemptMutation } from '../../store/apiSlice';
import { ProgressBar } from './ProgressBar';
import { QuestionCard } from './QuestionCard';
import { NavigationControls } from './NavigationControls';
import { Modal } from '../ui/Modal';
import './Quiz.css';

/**
 * QuizView — the main exam interface.
 * Renders progress bar, current question, navigation controls,
 * and the submission confirmation modal.
 */
export const QuizView: React.FC = () => {
    const dispatch = useAppDispatch();
    const {
        questions,
        currentQuestionIndex,
        answers,
        isSubmitted,
        showSubmitModal,
    } = useAppSelector((state) => state.quiz);
    const { attemptId } = useAppSelector((state) => state.attempt);

    // Mutation hook
    const [submitAttempt, { isLoading: isSubmitting }] = useSubmitAttemptMutation();

    const currentQuestion = questions[currentQuestionIndex];

    // Log QUESTION_VIEWED each time the index changes
    useEffect(() => {
        if (currentQuestion) {
            dispatch(viewQuestion(currentQuestion.id));
        }
    }, [currentQuestionIndex, currentQuestion, dispatch]);

    const handleAnswer = (answer: string) => {
        dispatch(setAnswer({ questionId: currentQuestion.id, answer }));
    };

    const handleCancelSubmit = () => {
        dispatch(cancelSubmit());
    };

    const handleConfirmSubmit = async () => {
        if (!attemptId) return;
        try {
            await submitAttempt({ attemptId, answers }).unwrap();
            dispatch(confirmSubmit());
        } catch (err) {
            console.error("Submission failed", err);
            // Handle error UI if needed
        }
    };

    // Count answered + unanswered for the modal summary
    const answeredCount = Object.values(answers).filter((a) => a?.trim()).length;
    const unansweredCount = questions.length - answeredCount;

    return (
        <div className="quiz-view">
            {/* Progress */}
            <ProgressBar />

            {/* Question */}
            <div className="quiz-view__content">
                {currentQuestion && (
                    <QuestionCard
                        question={currentQuestion}
                        currentAnswer={answers[currentQuestion.id] ?? ''}
                        onAnswer={handleAnswer}
                        isSubmitted={isSubmitted}
                    />
                )}
            </div>

            {/* Navigation */}
            <NavigationControls />

            {/* Submit Confirmation Modal */}
            <Modal
                isOpen={showSubmitModal}
                onClose={handleCancelSubmit}
                title="Confirm Submission"
                variant="warning"
            >
                <div className="quiz-submit-modal">
                    <p className="quiz-submit-modal__text">
                        Are you sure you want to submit your exam?
                    </p>

                    <div className="quiz-submit-modal__summary">
                        <div className="quiz-submit-modal__stat">
                            <span className="quiz-submit-modal__stat-value quiz-submit-modal__stat-value--answered">
                                {answeredCount}
                            </span>
                            <span className="quiz-submit-modal__stat-label">Answered</span>
                        </div>
                        <div className="quiz-submit-modal__stat">
                            <span className="quiz-submit-modal__stat-value quiz-submit-modal__stat-value--unanswered">
                                {unansweredCount}
                            </span>
                            <span className="quiz-submit-modal__stat-label">Unanswered</span>
                        </div>
                    </div>

                    {unansweredCount > 0 && (
                        <p className="quiz-submit-modal__caution">
                            You have {unansweredCount} unanswered question{unansweredCount > 1 ? 's' : ''}.
                            Once submitted, you cannot modify your answers.
                        </p>
                    )}

                    <div className="quiz-submit-modal__actions">
                        <button
                            className="quiz-nav__btn quiz-nav__btn--secondary"
                            onClick={handleCancelSubmit}
                            type="button"
                        >
                            Go Back
                        </button>
                        <button
                            className="quiz-nav__btn quiz-nav__btn--submit"
                            onClick={handleConfirmSubmit}
                            type="button"
                        >
                            Confirm & Submit
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};
