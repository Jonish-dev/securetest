import React, { useState } from 'react';
import { useAppSelector } from '../../store/hooks';
import { useSubmitAttemptMutation } from '../../store/apiSlice';
import { Modal } from '../../components/ui/Modal';

export const SubmissionControls: React.FC = () => {
    const { status, attemptId } = useAppSelector((state) => state.attempt);
    const [submitAttempt, { isLoading }] = useSubmitAttemptMutation();
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);

    if (status !== 'active') return null;

    const handleConfirmSubmit = async () => {
        if (attemptId) {
            try {
                await submitAttempt({ attemptId }).unwrap();
            } catch (err) {
                console.error('Failed to submit attempt:', err);
            }
        }
        setIsConfirmOpen(false);
    };

    return (
        <>
            <div className="mt-8 flex justify-end">
                <button
                    onClick={() => setIsConfirmOpen(true)}
                    className="px-8 py-3 bg-blue-600 text-white font-bold rounded-lg shadow-md hover:bg-blue-700 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all transform hover:-translate-y-0.5"
                >
                    Submit Assessment
                </button>
            </div>

            <Modal
                isOpen={isConfirmOpen}
                onClose={() => setIsConfirmOpen(false)}
                title="Confirm Submission"
            >
                <div>
                    <p className="text-gray-600 mb-6">
                        Are you sure you want to submit your assessment?
                        You will not be able to change your answers after this point.
                    </p>
                    <div className="flex justify-end space-x-3">
                        <button
                            onClick={() => setIsConfirmOpen(false)}
                            disabled={isLoading}
                            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleConfirmSubmit}
                            disabled={isLoading}
                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-bold shadow transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? 'Submitting...' : 'Yes, Submit'}
                        </button>
                    </div>
                </div>
            </Modal>
        </>
    );
};
