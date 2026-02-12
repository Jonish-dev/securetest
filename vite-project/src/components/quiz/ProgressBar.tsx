import React from 'react';
import { useAppSelector } from '../../store/hooks';

/**
 * ProgressBar — shows "Question X of 10" plus a segmented visual progress bar.
 * Segments are color-coded: completed (green), current (blue), unanswered (gray).
 */
export const ProgressBar: React.FC = () => {
    const { questions, currentQuestionIndex, questionStatuses } = useAppSelector(
        (state) => state.quiz
    );

    const totalQuestions = questions.length;
    const currentNumber = currentQuestionIndex + 1;

    return (
        <div className="quiz-progress">
            <div className="quiz-progress__label">
                <span className="quiz-progress__text">
                    Question <strong>{currentNumber}</strong> of <strong>{totalQuestions}</strong>
                </span>
                <span className="quiz-progress__section">
                    {questions[currentQuestionIndex]?.section}
                </span>
            </div>
            <div className="quiz-progress__bar" role="progressbar" aria-valuenow={currentNumber} aria-valuemin={1} aria-valuemax={totalQuestions}>
                {questions.map((q, i) => {
                    let segmentClass = 'quiz-progress__segment';
                    if (i === currentQuestionIndex) {
                        segmentClass += ' quiz-progress__segment--current';
                    } else if (questionStatuses[q.id] === 'answered') {
                        segmentClass += ' quiz-progress__segment--completed';
                    } else {
                        segmentClass += ' quiz-progress__segment--unanswered';
                    }
                    return <div key={q.id} className={segmentClass} />;
                })}
            </div>
        </div>
    );
};
