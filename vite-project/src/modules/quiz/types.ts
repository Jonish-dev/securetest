// ─── Question Types ───────────────────────────────────────────

export type QuestionType = 'choice' | 'text';

export interface ChoiceOption {
    id: string;
    label: string;
}

export interface Question {
    id: string;
    index: number; // 0-based
    type: QuestionType;
    text: string;
    section: string; // e.g. "Multiple Choice", "Short Answer", "Problem Solving"
    options?: ChoiceOption[]; // only for 'choice' type
    required: boolean;
}

// ─── Quiz State Types ─────────────────────────────────────────

export type QuestionStatus = 'unanswered' | 'answered';

export interface QuizState {
    questions: Question[];
    currentQuestionIndex: number;
    answers: Record<string, string>; // questionId → answer value
    questionStatuses: Record<string, QuestionStatus>;
    isSubmitted: boolean;
    showSubmitModal: boolean;
    validationWarning: string | null;
}
