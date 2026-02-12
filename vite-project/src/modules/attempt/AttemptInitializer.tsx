import React, { useEffect, useRef } from 'react';
import { useAppSelector } from '../../store/hooks';
import { useStartAttemptMutation } from '../../store/apiSlice';
import { StorageService } from '../../services/storage';

export const AttemptInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { status, error: sliceError } = useAppSelector((state) => state.attempt);
    const [startAttempt, { error: mutationError }] = useStartAttemptMutation();
    const initRef = useRef(false);

    useEffect(() => {
        if (status === 'idle' && !initRef.current) {
            initRef.current = true;
            const resumeId = StorageService.getItem<string>('attemptId');

            startAttempt({ resumeAttemptId: resumeId || undefined })
                .unwrap()
                .then((payload) => {
                    StorageService.setItem('attemptId', payload.attemptId);
                })
                .catch(async (err) => {
                    console.warn("Attempt start failed", err);
                    // If resume failed, try fresh start
                    if (resumeId) {
                        console.info("Retrying with fresh attempt...");
                        StorageService.removeItem('attemptId');
                        try {
                            const payload = await startAttempt({}).unwrap();
                            StorageService.setItem('attemptId', payload.attemptId);
                        } catch (retryErr) {
                            console.error("Fresh start also failed", retryErr);
                        }
                    }
                });
        }
    }, [status, startAttempt]);

    const [isFullscreen, setIsFullscreen] = React.useState(false);

    useEffect(() => {
        const checkFullscreen = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };

        document.addEventListener('fullscreenchange', checkFullscreen);
        checkFullscreen(); // Initial check

        return () => document.removeEventListener('fullscreenchange', checkFullscreen);
    }, []);

    const enterFullscreen = async () => {
        try {
            await document.documentElement.requestFullscreen();
        } catch (err) {
            console.error("Error attempting to enable fullscreen:", err);
        }
    };

    if (status === 'initializing') {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <div className="text-lg font-semibold text-gray-700">Initializing Secure Environment...</div>
                </div>
            </div>
        );
    }

    const effectiveError = sliceError || (mutationError as any)?.data?.message || 'Initialization Failed';

    if (status === 'error') {
        return (
            <div className="flex items-center justify-center min-h-screen bg-red-50">
                <div className="p-6 bg-white rounded shadow-md max-w-md text-center">
                    <h2 className="text-red-600 text-xl font-bold mb-2">Initialization Failed</h2>
                    <p className="text-gray-600 mb-4">{effectiveError}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    // Fullscreen Gate
    if (status === 'active' && !isFullscreen) {
        return (
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gray-900 bg-opacity-95 backdrop-blur-sm text-white p-4">
                <div className="max-w-md text-center">
                    <div className="mb-6">
                        <svg className="w-16 h-16 mx-auto text-yellow-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        <h2 className="text-2xl font-bold mb-2">Secure Browser Environment</h2>
                        <p className="text-gray-300">
                            This assessment requires Fullscreen Mode.
                            Exiting fullscreen will be recorded as a violation.
                        </p>
                    </div>

                    <button
                        onClick={enterFullscreen}
                        className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-lg transition transform hover:scale-105"
                    >
                        Enter Fullscreen to Start
                    </button>
                </div>
            </div>
        );
    }

    return <>{children}</>;
};
