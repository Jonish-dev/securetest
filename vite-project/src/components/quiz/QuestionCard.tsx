import React, { useEffect, useRef } from 'react';
import type { Question } from '../../modules/quiz/types';

interface QuestionCardProps {
    question: Question;
    currentAnswer: string;
    onAnswer: (answer: string) => void;
    isSubmitted: boolean;
}

/**
 * QuestionCard — renders a single question.
 * Supports 'choice' (radio buttons) and 'text' (textarea) types.
 * Includes a subtle fade-in transition.
 */
export const QuestionCard: React.FC<QuestionCardProps> = ({
    question,
    currentAnswer,
    onAnswer,
    isSubmitted,
}) => {
    const cardRef = useRef<HTMLDivElement>(null);

    // Fade-in on question change
    useEffect(() => {
        const el = cardRef.current;
        if (!el) return;
        el.classList.remove('quiz-card--visible');
        // Force reflow
        void el.offsetWidth;
        el.classList.add('quiz-card--visible');
    }, [question.id]);

    return (
        <div ref={cardRef} className="quiz-card" key={question.id}>
            {/* Section badge */}
            <span className="quiz-card__section">{question.section}</span>

            {/* Question text */}
            <h2 className="quiz-card__question">{question.text}</h2>

            {/* Answer area */}
            <div className="quiz-card__answer-area">
                {question.type === 'choice' && question.options ? (
                    <div className="quiz-card__options" role="radiogroup" aria-label="Answer options">
                        {question.options.map((opt) => {
                            const isSelected = currentAnswer === opt.id;
                            return (
                                <label
                                    key={opt.id}
                                    className={`quiz-card__option ${isSelected ? 'quiz-card__option--selected' : ''}`}
                                >
                                    <input
                                        type="radio"
                                        name={`question-${question.id}`}
                                        value={opt.id}
                                        checked={isSelected}
                                        onChange={() => onAnswer(opt.id)}
                                        disabled={isSubmitted}
                                        className="quiz-card__radio"
                                    />
                                    <span className="quiz-card__radio-indicator" />
                                    <span className="quiz-card__option-label">{opt.label}</span>
                                </label>
                            );
                        })}
                    </div>
                ) : (
                    <textarea
                        className="quiz-card__textarea"
                        value={currentAnswer}
                        onChange={(e) => onAnswer(e.target.value)}
                        disabled={isSubmitted}
                        placeholder="Type your answer here..."
                        rows={8}
                        onPaste={(e) => e.preventDefault()}
                    />
                )}
            </div>
        </div>
    );
};
