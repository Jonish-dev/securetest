import React from 'react';
import clsx from 'clsx';

interface BadgeProps {
    variant?: 'default' | 'success' | 'warning' | 'danger' | 'neutral';
    children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', children }) => {
    return (
        <span className={clsx(
            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
            variant === 'default' && "bg-blue-100 text-blue-800",
            variant === 'success' && "bg-green-100 text-green-800",
            variant === 'warning' && "bg-yellow-100 text-yellow-800",
            variant === 'danger' && "bg-red-100 text-red-800",
            variant === 'neutral' && "bg-gray-100 text-gray-800"
        )}>
            {children}
        </span>
    );
};
