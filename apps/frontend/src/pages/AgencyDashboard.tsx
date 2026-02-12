import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutDashboard, Coins, List } from 'lucide-react';
import { PageTransition } from '../components/ui/Motion';
import { PageContainer } from '../layouts/PageContainer';
import { useAuth } from '../contexts/AuthContext';
import { DashboardHeader } from '../components/DashboardHeader';
import { Notifications } from '../components/Notifications';
import { notificationApi } from '../services/api';
import { useLanguage } from '../i18n';
import { useTheme } from '../contexts/ThemeContext';
import { events } from '../utils/events';

// Imported Sub-components
import { ManagerDashboard } from '../features/dashboard/ManagerDashboard';
import { EmployeeDashboard } from '../features/dashboard/EmployeeDashboard';
import { ManifestView } from '../features/dashboard/ManifestView';

export const AgencyDashboard: React.FC = () => {
    const { user } = useAuth();
    const { t } = useLanguage();
    const { isDark } = useTheme();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = (searchParams.get('tab') as 'operations' | 'counter' | 'manifest') || 'operations';

    const setActiveTab = (tab: string) => {
        setSearchParams(prev => {
            prev.set('tab', tab);
            return prev;
        });
    };

    const [showNotifications, setShowNotifications] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchUnread = () => notificationApi.unreadCount().then(setUnreadCount).catch(() => { });

    useEffect(() => {
        fetchUnread();
        const interval = setInterval(fetchUnread, 30000);
        return () => clearInterval(interval);
    }, []);

    // 🔔 الاستماع للإشعارات الجديدة وتحديث العداد فوراً
    useEffect(() => {
        const handleNewNotification = () => fetchUnread();
        events.on('new_notification', handleNewNotification);
        return () => events.off('new_notification', handleNewNotification);
    }, []);

    if (!user || !user.agency_id) return <div className={`p-10 text-center font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('agency.noAgency')}</div>;

    return (
        <PageContainer className={isDark ? 'bg-slate-950' : 'bg-gray-50'} withBottomNav>
            <Notifications isOpen={showNotifications} onClose={() => setShowNotifications(false)} userId={user.user_id} />
            <DashboardHeader
                user={user}
                onNotificationClick={() => {
                    setShowNotifications(true);
                    setUnreadCount(0);
                }}
                unreadCount={unreadCount}
            >
                {user.role !== 'agency_manager' && (
                    <div className={`backdrop-blur-xl p-1 rounded-2xl shadow-lg border flex justify-between gap-1 w-full ${isDark ? 'bg-slate-800/80 border-slate-700 shadow-slate-900/50' : 'bg-white/80 shadow-purple-100/50 border-white/50'}`}>
                        <button
                            onClick={() => setActiveTab('operations')}
                            className={`flex-1 py-2.5 px-1 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap flex items-center justify-center gap-1.5 ${activeTab === 'operations' ? (isDark ? 'bg-primary text-white shadow-md' : 'bg-gray-900 text-white shadow-md') : (isDark ? 'text-gray-400 hover:bg-slate-700' : 'text-gray-500 hover:bg-gray-50')}`}
                        >
                            <LayoutDashboard size={16} className="sm:w-[18px] sm:h-[18px]" /> {t('agency.operations')}
                        </button>
                        <button
                            onClick={() => setActiveTab('counter')}
                            className={`flex-1 py-2.5 px-1 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap flex items-center justify-center gap-1.5 ${activeTab === 'counter' ? (isDark ? 'bg-primary text-white shadow-md' : 'bg-gray-900 text-white shadow-md') : (isDark ? 'text-gray-400 hover:bg-slate-700' : 'text-gray-500 hover:bg-gray-50')}`}
                        >
                            <Coins size={16} className="sm:w-[18px] sm:h-[18px]" /> {t('agency.counter')}
                        </button>
                        <button
                            onClick={() => setActiveTab('manifest')}
                            className={`flex-1 py-2.5 px-1 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap flex items-center justify-center gap-1.5 ${activeTab === 'manifest' ? (isDark ? 'bg-primary text-white shadow-md' : 'bg-gray-900 text-white shadow-md') : (isDark ? 'text-gray-400 hover:bg-slate-700' : 'text-gray-500 hover:bg-gray-50')}`}
                        >
                            <List size={16} className="sm:w-[18px] sm:h-[18px]" /> {t('agency.manifest')}
                        </button>
                    </div>
                )}
            </DashboardHeader>

            <PageTransition className="pb-32">

                {user.role === 'agency_manager' ? (
                    <div className="max-w-5xl mx-auto pt-8">
                        <div className="px-6 mb-8">
                            <h1 className={`text-3xl font-black tracking-tight mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('agency.managerDashboard')}</h1>
                            <p className={`font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('agency.managerDashboardDesc')}</p>
                        </div>
                        <ManagerDashboard agencyId={user.agency_id} />
                    </div>
                ) : (
                    <div className="max-w-5xl mx-auto pt-4">
                        {/* Employee Navigation */}
                        {/* Tabs moved to Header */}

                        {activeTab === 'operations' && <EmployeeDashboard agencyId={user.agency_id} userId={user.user_id} activeTab="operations" />}
                        {activeTab === 'counter' && <EmployeeDashboard agencyId={user.agency_id} userId={user.user_id} activeTab="counter" />}
                        {activeTab === 'manifest' && <ManifestView agencyId={user.agency_id} />}
                    </div>
                )}
            </PageTransition>
        </PageContainer>
    );
};
