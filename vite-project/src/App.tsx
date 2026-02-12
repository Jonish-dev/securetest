import { useEffect, useState } from 'react';
import { AttemptInitializer } from './modules/attempt/AttemptInitializer';
import { EnforcementMonitor } from './modules/enforcement/EnforcementMonitor';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { AssessmentLayout } from './components/layout/AssessmentLayout';
import { QuizView } from './components/quiz/QuizView';
import { Modal } from './components/ui/Modal';
import { Toast } from './components/ui/Toast';
import { dismissWarning, unlockAssessment } from './modules/enforcement/enforcementSlice';
import { useAttemptLifecycle } from './hooks/useAttemptLifecycle';

import './App.css';

function App() {
  const dispatch = useAppDispatch();
  const { status } = useAppSelector((state) => state.attempt);
  const { currentWarning, isRedFlagged, violationScore } = useAppSelector((state) => state.enforcement);
  const { isSubmitted } = useAppSelector((state) => state.quiz);
  const [showToast, setShowToast] = useState(false);

  // Enforce lifecycle rules (expiry, red flags)
  useAttemptLifecycle();

  // Sync toast state with currentWarning (if not modal)
  useEffect(() => {
    if (currentWarning && !currentWarning.isModal) {
      setShowToast(true);
    }
  }, [currentWarning]);

  const handleDismissToast = () => {
    setShowToast(false);
    dispatch(dismissWarning());
  };

  const handleReturnToSecure = async () => {
    if (document.fullscreenElement === null) {
      try {
        await document.documentElement.requestFullscreen();
        dispatch(unlockAssessment());
        dispatch(dismissWarning());
      } catch (e) {
        console.error("Failed to re-enter fullscreen", e);
      }
    } else {
      dispatch(unlockAssessment());
      dispatch(dismissWarning());
    }
  };

  return (
    <AttemptInitializer>
      <EnforcementMonitor />

      {/* Global Warning Toast */}
      {showToast && currentWarning && !currentWarning.isModal && !isRedFlagged && (
        <div className="fixed top-20 right-4 z-50 animate-fade-in-down">
          <Toast
            message={currentWarning.message}
            type="warning"
            onClose={handleDismissToast}
          />
        </div>
      )}

      {/* RED FLAG: Permanent Termination Screen */}
      {isRedFlagged && (
        <Modal
          isOpen={true}
          title="Exam Terminated"
          variant="danger"
          preventClose={true}
        >
          <div className="red-flag-modal">
            <div className="red-flag-modal__icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <p className="red-flag-modal__message">
              Your exam has been <strong>permanently terminated</strong> due to repeated security violations.
            </p>
            <div className="red-flag-modal__details">
              <span>Violation Score: <strong>{violationScore}</strong></span>
              <span>Status: <strong>Red Flagged</strong></span>
            </div>
            <p className="red-flag-modal__footer">
              This incident has been logged and reported. You may not continue this assessment.
            </p>
          </div>
        </Modal>
      )}

      {/* Normal Locked/Critical Modal (below red-flag threshold) */}
      {!isRedFlagged && currentWarning && currentWarning.isModal && (
        <Modal
          isOpen={true}
          title="Security Violation Detected"
          variant="danger"
          preventClose={true}
        >
          <div className="text-center">
            <p className="mb-4 text-gray-700">{currentWarning.message}</p>
            <p className="mb-6 text-sm text-gray-500">
              You have exited the secure environment.
              Please return to full screen immediately to continue your assessment.
            </p>
            <button
              onClick={handleReturnToSecure}
              className="w-full py-2 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded transition"
            >
              Return to Secure Mode
            </button>
          </div>
        </Modal>
      )}

      {/* Main Content Area */}
      {(status === 'active' || status === 'warning' || status === 'locked' || status === 'submitted' || status === 'expired') ? (
        <AssessmentLayout>
          {(status === 'active' || status === 'warning') && !isSubmitted ? (
            <QuizView />
          ) : (
            <div className={(isRedFlagged || status === 'locked' || status === 'expired') ? 'quiz-terminated' : 'quiz-submitted'}>
              <div className={(isRedFlagged || status === 'locked' || status === 'expired') ? 'quiz-terminated__icon' : 'quiz-submitted__icon'}>
                {(isRedFlagged || status === 'locked' || status === 'expired') ? (
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                  </svg>
                ) : (
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <h2 className={(isRedFlagged || status === 'locked' || status === 'expired') ? 'quiz-terminated__title' : 'quiz-submitted__title'}>
                {(isRedFlagged || status === 'locked' || status === 'expired') ? 'Exam Terminated' : 'Assessment Submitted'}
              </h2>
              <p className={(isRedFlagged || status === 'locked' || status === 'expired') ? 'quiz-terminated__message' : 'quiz-submitted__message'}>
                {(isRedFlagged || status === 'locked' || status === 'expired')
                  ? 'This attempt has been terminated and locked for review.'
                  : 'Thank you. Your responses have been successfully recorded.'}
              </p>
            </div>
          )}
        </AssessmentLayout>
      ) : (
        <div className="min-h-screen bg-gray-50" />
      )}
    </AttemptInitializer>
  );
}

export default App;
