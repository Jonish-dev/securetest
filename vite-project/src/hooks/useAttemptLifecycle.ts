import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setAttemptStatus } from '../modules/attempt/attemptSlice';
import { forceSubmit } from '../modules/quiz/quizSlice';

/**
 * Hook to manage attempt lifecycle events (Expiry, Red Flag).
 * Enforces submission when conditions are met.
 */
export const useAttemptLifecycle = () => {
    const dispatch = useAppDispatch();
    const { status } = useAppSelector((state) => state.attempt);
    const { isRedFlagged } = useAppSelector((state) => state.enforcement);
    const { isExpired } = useAppSelector((state) => state.timer);
    const { isSubmitted } = useAppSelector((state) => state.quiz);

    // Timer expiry → force submit the quiz
    useEffect(() => {
        if (isExpired && (status === 'active' || status === 'warning') && !isSubmitted) {
            dispatch(forceSubmit());
            dispatch(setAttemptStatus('expired'));
        }
    }, [isExpired, status, isSubmitted, dispatch]);

    // RED FLAG: Violation threshold exceeded → immediate force submit
    useEffect(() => {
        if (isRedFlagged && !isSubmitted) {
            dispatch(forceSubmit());
            dispatch(setAttemptStatus('locked'));
        }
    }, [isRedFlagged, isSubmitted, dispatch]);
};
