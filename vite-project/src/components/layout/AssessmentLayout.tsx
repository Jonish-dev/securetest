import React, { useState } from 'react';
import { TimerDisplay } from '../../modules/timer/TimerDisplay';
import { useAppSelector } from '../../store/hooks';
import { Badge } from '../ui/Badge';
import clsx from 'clsx';

interface AssessmentLayoutProps {
    children: React.ReactNode;
}

export const AssessmentLayout: React.FC<AssessmentLayoutProps> = ({ children }) => {
    const { attemptId } = useAppSelector((state) => state.attempt);
    const { violationCount } = useAppSelector((state) => state.enforcement);
    const [isSidebarOpen, setSidebarOpen] = useState(true);

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm h-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex justify-between items-center">
                    <div className="flex items-center space-x-4">
                        <div className="flex flex-col">
                            <span className="text-sm text-gray-500 font-semibold uppercase tracking-wider">Assessment ID</span>
                            <span className="font-mono text-gray-900 font-bold">{attemptId || '---'}</span>
                        </div>
                        <Badge variant={violationCount > 0 ? 'danger' : 'success'}>
                            {violationCount > 0 ? `${violationCount} Violations` : 'Secure'}
                        </Badge>
                    </div>

                    <div className="flex items-center space-x-4">
                        <TimerDisplay />
                        <button
                            onClick={() => setSidebarOpen(!isSidebarOpen)}
                            className="p-2 text-gray-400 hover:text-gray-600 focus:outline-none"
                        >
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex-1 flex overflow-hidden">
                <main className="flex-1 overflow-y-auto p-6 lg:p-10">
                    <div className="max-w-4xl mx-auto">
                        {children}
                    </div>
                </main>

                {/* Right Sidebar (System Status/Logs) */}
                <aside
                    className={clsx(
                        "bg-white border-l border-gray-200 overflow-y-auto transition-all duration-300 ease-in-out",
                        isSidebarOpen ? "w-80" : "w-0"
                    )}
                >
                    <div className="p-6 w-80">
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
                            System Status
                        </h3>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Network</span>
                                <Badge variant="success">Online</Badge>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Fullscreen</span>
                                <Badge variant="success">Active</Badge>
                            </div>

                            <div className="mt-8">
                                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                    Event Log
                                </h3>
                                <div className="text-xs text-gray-400 italic">
                                    No recent warnings.
                                </div>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
};


