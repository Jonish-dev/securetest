import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';

interface ModalProps {
    isOpen: boolean;
    onClose?: () => void;
    title: string;
    children: React.ReactNode;
    variant?: 'default' | 'danger' | 'warning';
    preventClose?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    variant = 'default',
    preventClose = false
}) => {
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (isOpen && !preventClose && onClose && e.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            document.body.style.overflow = 'hidden';
            window.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.body.style.overflow = 'unset';
            window.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onClose, preventClose]);

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900 bg-opacity-75 backdrop-blur-sm transition-opacity">
            <div
                ref={modalRef}
                className={clsx(
                    "bg-white rounded-lg shadow-xl w-full max-w-md transform transition-all",
                    variant === 'danger' && "border-t-4 border-red-600",
                    variant === 'warning' && "border-t-4 border-yellow-500",
                    variant === 'default' && "border-t-4 border-blue-600"
                )}
                role="dialog"
                aria-modal="true"
            >
                <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className={clsx("text-lg font-bold",
                            variant === 'danger' ? "text-red-600" : "text-gray-900"
                        )}>
                            {title}
                        </h3>
                        {!preventClose && onClose && (
                            <button onClick={onClose} className="text-gray-400 hover:text-gray-500 transition">
                                <span className="sr-only">Close</span>
                                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>
                    <div className="text-gray-600">
                        {children}
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};
