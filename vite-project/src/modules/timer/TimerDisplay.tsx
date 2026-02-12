import React from 'react';
import { useSecureTimer } from './useSecureTimer';
import clsx from 'clsx';

export const TimerDisplay: React.FC = () => {
    const { remainingSeconds } = useSecureTimer();

    if (remainingSeconds === null) return null;

    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    const isWarning = remainingSeconds < 300; // 5 minutes

    return (
        <div className={clsx(
            "fixed top-4 right-4 px-4 py-2 rounded-lg text-xl font-mono font-bold shadow-md transition-colors",
            isWarning ? "bg-red-100 text-red-600 border border-red-300 animate-pulse" : "bg-white text-gray-800 border border-gray-200"
        )}>
            Time Remaining: {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </div>
    );
};
