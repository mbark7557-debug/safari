import React from 'react';
import { User } from '../types';
import { Building2, LogOut, Bell, Moon, Sun } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../i18n';
import { StickyHeader } from './Common';

interface DashboardHeaderProps {
    user: User;
    onNotificationClick: () => void;
    unreadCount: number;
    children?: React.ReactNode;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({ user, onNotificationClick, unreadCount, children }) => {
    const { logout } = useAuth();
    const { t } = useLanguage();
    const { isDark, toggleTheme } = useTheme();

    return (
        <StickyHeader className="px-6">
            <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                    <div className="relative group cursor-pointer hidden sm:block">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-purple-600 p-0.5 shadow-md shadow-purple-200 dark:shadow-none transition-transform group-hover:scale-105">
                            <div className="w-full h-full bg-white dark:bg-gray-900 rounded-[10px] flex items-center justify-center overflow-hidden">
                                <Building2 size={20} className="text-primary" />
                            </div>
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white dark:border-gray-900 rounded-full animate-pulse"></div>
                    </div>

                    <div>
                        <h1 className="text-lg font-black text-gray-900 dark:text-white tracking-tight leading-none mb-1">
                            {user.agency?.name || t('admin.unknownAgency')}
                        </h1>
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-md">
                                {t(`roles.${user.role}`)}
                            </span>
                            <span className="text-[10px] font-medium text-gray-400 dark:text-gray-500 dir-ltr font-mono">
                                @{user.username}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Theme Toggle */}
                    <button
                        onClick={toggleTheme}
                        className={`w-10 h-10 rounded-xl transition-colors flex items-center justify-center border shadow-sm ${isDark ? 'bg-gray-800 text-yellow-400 border-gray-700 hover:bg-gray-700' : 'bg-white text-gray-400 border-gray-100 hover:text-yellow-500 hover:bg-yellow-50'}`}
                        title={isDark ? t('settings.lightMode') : t('settings.darkMode')}
                    >
                        {isDark ? <Sun size={20} /> : <Moon size={20} />}
                    </button>

                    <button onClick={onNotificationClick} className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-purple-50 dark:hover:bg-gray-700 hover:text-primary transition-colors flex items-center justify-center border border-gray-100 dark:border-gray-700 shadow-sm relative group">
                        <Bell size={20} className="group-hover:animate-swing" />
                        {unreadCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-white dark:border-gray-800"></span>}
                    </button>

                    <button
                        onClick={logout}
                        className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-500 dark:hover:text-red-400 transition-colors flex items-center justify-center border border-gray-100 dark:border-gray-700 shadow-sm"
                        title={t('auth.logout')}
                    >
                        <LogOut size={20} className="rtl:rotate-180" />
                    </button>
                </div>
            </div>
            {children}
        </StickyHeader>
    );
};
