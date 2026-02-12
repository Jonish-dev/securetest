import React, { useEffect } from 'react';
import clsx from 'clsx';

interface ToastProps {
    message: string;
    type?: 'info' | 'success' | 'warning' | 'error';
    onClose: () => void;
    duration?: number;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'info', onClose, duration = 3000 }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, duration);

        return () => clearTimeout(timer);
    }, [duration, onClose]);

    return (
        <div className={clsx(
            "flex items-center p-4 mb-4 text-sm rounded-lg shadow-lg border-l-4 transition-all transform translate-y-0",
            type === 'info' && "bg-blue-50 text-blue-800 border-blue-600",
            type === 'success' && "bg-green-50 text-green-800 border-green-600",
            type === 'warning' && "bg-yellow-50 text-yellow-800 border-yellow-600",
            type === 'error' && "bg-red-50 text-red-800 border-red-600"
        )} role="alert">
            <div className="font-medium">{message}</div>
            <button
                onClick={onClose}
                className={clsx(
                    "ml-auto -mx-1.5 -my-1.5 rounded-lg p-1.5 inline-flex h-8 w-8 hover:bg-opacity-20 hover:bg-gray-900 focus:ring-2 focus:ring-gray-300",
                    type === 'info' && "text-blue-500",
                    type === 'success' && "text-green-500",
                    type === 'warning' && "text-yellow-500",
                    type === 'error' && "text-red-500"
                )}
            >
                <span className="sr-only">Close</span>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"></path>
                </svg>
            </button>
        </div>
    );
};
