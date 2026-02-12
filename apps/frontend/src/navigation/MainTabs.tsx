import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from '../layouts/BottomNav';
import { useAuth } from '../contexts/AuthContext';

export const MainTabs: React.FC = () => {
    const { user } = useAuth();
    const location = useLocation();

    if (!user) return null;

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 relative transition-colors duration-300">
            <div className={`${user.role === 'passenger' ? 'max-w-md mx-auto shadow-2xl shadow-slate-200/50 dark:shadow-none' : 'w-full'} bg-slate-50 dark:bg-slate-950 min-h-screen relative transition-all duration-300`}>
                {/* Background Decoration - Optimized for both modes */}
                <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-0">
                    <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-500/5 dark:bg-purple-500/10 rounded-full blur-3xl"></div>
                    <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-500/5 dark:bg-blue-500/10 rounded-full blur-3xl"></div>
                </div>

                <div className="relative z-10 w-full">
                    <Outlet />
                </div>

                {!location.search.includes('step=seats') && (
                    <BottomNav
                        role={user.role}
                    />
                )}
            </div>
        </div>
    );
};
