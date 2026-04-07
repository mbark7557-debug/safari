import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, Briefcase, Coins, Plus, Trash2, Activity, Shield, TrendingUp, Building2, Phone, MapPin, User, Lock, Unlock, Search, AlertTriangle, ArrowRight, CheckCircle, LogOut, Bell, Settings, Moon, Sun } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { PageTransition, StaggerContainer, FadeInItem } from '../components/ui/Motion';
import { PageContainer } from '../layouts/PageContainer';
import { StorageService } from '../services/storage';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n';
import { useTheme } from '../contexts/ThemeContext';
import { Badge, StickyHeader } from '../components/Common';
import { notificationApi, adminApi, paymentApi } from '../services/api';
import { Agency, SystemStats } from '../types';
import { Notifications } from '../components/Notifications';
import { formatCurrency, formatNumber } from '../utils/format';
import { events } from '../utils/events';

export function AdminDashboard() {
    const [searchParams, setSearchParams] = useSearchParams();
    const viewMode = (searchParams.get('view') as 'list' | 'add') || 'list';
    const { showToast } = useToast();
    const { user, logout } = useAuth();
    const { t } = useLanguage();
    const { isDark, toggleTheme } = useTheme();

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

    useEffect(() => {
        if (showNotifications) setUnreadCount(0);
    }, [showNotifications]);

    const setViewMode = (mode: 'list' | 'add') => {
        setSearchParams(prev => {
            prev.set('view', mode);
            return prev;
        });
    };

    const [stats, setStats] = useState<SystemStats>({
        totalPlatformRevenue: 0, totalSales: 0, totalAgencies: 0, activeAgencies: 0,
        totalUsers: 0, activeTrips: 0, totalBuses: 0, totalBookings: 0,
        todayTotalSales: 0, todayTotalBookings: 0, todayPlatformRevenue: 0,
        agencyBreakdown: [], topAgencies: [], dailyRevenue: [], growthRate: 0, totalRevenue: 0
    });
    const [agencies, setAgencies] = useState<Agency[]>([]);
    const [loading, setLoading] = useState(false);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    // New Agency Form
    const [newAgency, setNewAgency] = useState({ name: '', contact: '', phone: '', address: '', managerUsername: '', managerPassword: '' });
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const s = await StorageService.getSystemStats();
            const a = await StorageService.getAgencies();
            // Ensure status is set (mock if missing)
            const agenciesWithStatus = a.map(agency => ({ ...agency, status: agency.status || 'active' }));
            setStats(s);
            setAgencies(agenciesWithStatus);
        } catch (e) {
            showToast(t('common.error'), "error");
        }
        setLoading(false);
    }

    const handleAddAgency = async () => {
        if (!newAgency.name || !newAgency.managerUsername || !newAgency.managerPassword) {
            showToast(t('admin.fillFields'), "error");
            return;
        }
        if (newAgency.managerPassword.length < 6) {
            showToast(t('admin.passwordError'), "error");
            return;
        }
        if (/\s/.test(newAgency.managerUsername)) {
            showToast(t('admin.usernameError'), "error");
            return;
        }
        if (newAgency.phone && !/^0[19]\d{8}$/.test(newAgency.phone)) {
            showToast(t('admin.phoneError'), "error");
            return;
        }
        setProcessing(true);
        try {
            await adminApi.addAgency({
                name: newAgency.name,
                contactPerson: newAgency.contact,
                phoneNumber: newAgency.phone,
                address: newAgency.address,
                managerUsername: newAgency.managerUsername,
                managerPassword: newAgency.managerPassword,
            });

            showToast(t('admin.agencyAdded'), "success");
            setNewAgency({ name: '', contact: '', phone: '', address: '', managerUsername: '', managerPassword: '' });
            setViewMode('list');
            loadData();

        } catch (e: any) {
            showToast(e.message || t('common.error'), "error");
        } finally {
            setProcessing(false);
        }
    }

    const handleDeleteAgency = async (id: string) => {
        if (!window.confirm(t('common.confirm'))) return;

        try {
            await StorageService.deleteAgency(id);
            showToast(t('admin.agencyDeleted'), "info");
            loadData();
        } catch (e) {
            showToast(t('common.error'), "error");
        }
    }

    const [activeTab, setActiveTab] = useState<'agencies' | 'settings' | 'notifications' | 'payments'>('agencies');
    const [commissionRate, setCommissionRate] = useState(5);
    const [maintenanceMode, setMaintenanceMode] = useState(false);
    const [allowBrowsing, setAllowBrowsing] = useState(true);
    const [notifTitle, setNotifTitle] = useState('');
    const [notifMessage, setNotifMessage] = useState('');

    const [pendingPayments, setPendingPayments] = useState<any[]>([]);
    
    const loadPendingPayments = async () => {
        try {
            const data = await paymentApi.getPending();
            setPendingPayments(data);
        } catch(e) {}
    }

    useEffect(() => {
        if(activeTab === 'payments') {
            loadPendingPayments();
        }
    }, [activeTab]);

    const handleApprovePayment = async (id: string) => {
        if(!window.confirm('هل متأكد من قبول الإيصال؟ سيتم تأكيد المقعد للمستخدم.')) return;
        try {
            await paymentApi.approveReceipt(id);
            showToast("تم تأكيد الدفع بنجاح", "success");
            loadPendingPayments();
        } catch(e: any) {
            showToast(e.message, "error");
        }
    }

    const handleRejectPayment = async (id: string) => {
        const note = prompt("سبب الرفض (اختياري)?");
        if(note === null) return;
        try {
            await paymentApi.rejectReceipt(id, note || "");
            showToast("تم رفض الدفع وإلغاء الحجز", "success");
            loadPendingPayments();
        } catch(e: any) {
            showToast(e.message, "error");
        }
    }

    useEffect(() => {
        // Load settings on mount
        StorageService.getSystemSettings().then(s => {
            setMaintenanceMode(s.maintenanceMode);
            setCommissionRate(s.commissionRate);
            setAllowBrowsing(s.allowBrowsing ?? true);
        });
    }, []);

    const handleSaveSettings = async () => {
        await StorageService.saveSystemSettings({ maintenanceMode, commissionRate, allowBrowsing });
        showToast(t('admin.settingsSaved'), "success");
    }

    const handleUpdateAgencyCommission = async (agencyId: string, newRate: number) => {
        try {
            await adminApi.updateAgency(agencyId, { commissionRate: newRate });
            setAgencies(prev => prev.map(a => a.agency_id === agencyId ? { ...a, commissionRate: newRate } : a));
            showToast(t('admin.settingsSaved'), "success");
        } catch (e) {
            showToast(t('common.error'), "error");
        }
    }

    const handleSendNotification = async () => {
        if (!notifTitle || !notifMessage) {
            showToast(t('admin.fillFields'), "error");
            return;
        }

        await StorageService.addNotification({
            id: '',
            user_id: 'all',
            title: notifTitle,
            message: notifMessage,
            date: new Date().toISOString(),
            read: false,
            type: 'system'
        });

        showToast(t('admin.notifSent'), "success");
        setNotifTitle('');
        setNotifMessage('');
    }

    const toggleAgencyStatus = async (id: string) => {
        try {
            const updatedAgency = await adminApi.toggleAgencyStatus(id);
            const newStatus = updatedAgency.status;
            setAgencies(prev => prev.map(agency =>
                agency.agency_id === id ? { ...agency, status: newStatus } : agency
            ));
            showToast(newStatus === 'suspended' ? t('admin.suspended') : t('admin.active'), newStatus === 'suspended' ? "error" : "success");
        } catch (e: any) {
            showToast(e.message || t('common.error'), "error");
        }
    };

    return (
        <PageContainer className={isDark ? 'bg-slate-950' : 'bg-gray-50'} noPadding withBottomNav>
            <Notifications isOpen={showNotifications} onClose={() => setShowNotifications(false)} userId={user?.user_id || ''} />
            <PageTransition className="pb-32 px-4">
                <StickyHeader className="mb-10">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h1 className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('admin.dashboard')}</h1>
                            <p className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('admin.overview')}</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className={`hidden sm:flex items-center gap-2 px-4 py-2 rounded-full shadow-sm border transition-colors ${maintenanceMode ? (isDark ? 'bg-amber-900/30 border-amber-800' : 'bg-amber-50 border-amber-100') : (isDark ? 'bg-emerald-900/30 border-emerald-800' : 'bg-white border-gray-100')}`}>
                                <div className={`w-2 h-2 rounded-full animate-pulse ${maintenanceMode ? 'bg-amber-500' : 'bg-emerald-500'}`}></div>
                                <span className={`text-xs font-bold ${maintenanceMode ? (isDark ? 'text-amber-500' : 'text-amber-700') : (isDark ? 'text-emerald-500' : 'text-gray-600')}`}>{maintenanceMode ? t('admin.maintenance') : t('admin.systemActive')}</span>
                            </div>

                            <button
                                onClick={toggleTheme}
                                className={`w-10 h-10 rounded-xl transition-colors flex items-center justify-center border shadow-sm ${isDark ? 'bg-gray-800 text-yellow-400 border-gray-700 hover:bg-gray-700' : 'bg-white text-gray-400 border-gray-100 hover:text-yellow-500 hover:bg-yellow-50'}`}
                            >
                                {isDark ? <Sun size={20} /> : <Moon size={20} />}
                            </button>

                            <button onClick={() => setShowNotifications(true)} className={`w-10 h-10 rounded-xl transition-colors flex items-center justify-center border shadow-sm relative ${isDark ? 'bg-gray-800 text-gray-400 border-gray-700 hover:bg-gray-700 hover:text-primary' : 'bg-white text-gray-500 border-gray-100 hover:bg-purple-50 hover:text-primary'}`}>
                                <Bell size={20} />
                                {unreadCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-white"></span>}
                            </button>
                            <button
                                onClick={logout}
                                className={`w-10 h-10 rounded-xl transition-colors flex items-center justify-center border shadow-sm ${isDark ? 'bg-gray-800 text-gray-400 border-gray-700 hover:bg-red-900/30 hover:text-red-400' : 'bg-white text-gray-500 border-gray-100 hover:bg-red-50 hover:text-red-500'}`}
                                title={t('auth.logout')}
                            >
                                <LogOut size={20} className="rtl:rotate-180" />
                            </button>
                        </div>
                    </div>
                </StickyHeader>


                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <StatCard
                        title={t('admin.platformRevenue') || 'أرباح المنصة'}
                        value={formatCurrency(stats.totalPlatformRevenue || stats.totalRevenue || 0)}
                        icon={<Coins size={24} />}
                        color="bg-emerald-500"
                        trend={stats.totalBookings > 0 && stats.growthRate !== 0 ? `${stats.growthRate > 0 ? '+' : ''}${stats.growthRate}% ${t('admin.thisWeek') || 'هذا الأسبوع'}` : undefined}
                    />
                    <StatCard
                        title={t('admin.totalSales') || 'إجمالي المبيعات'}
                        value={formatCurrency(stats.totalSales || 0)}
                        icon={<TrendingUp size={24} />}
                        color="bg-blue-500"
                        trend={`${formatNumber(stats.totalBookings || 0)} ${t('admin.bookings') || 'حجز'}`}
                    />
                    <StatCard
                        title={t('admin.totalAgencies')}
                        value={formatNumber(stats.totalAgencies || 0)}
                        icon={<Building2 size={24} />}
                        color="bg-purple-500"
                        trend={`${formatNumber(stats.activeAgencies || 0)} ${t('admin.active')}`}
                    />
                    <StatCard
                        title={t('admin.todayStats') || 'اليوم'}
                        value={formatCurrency(stats.todayTotalSales || 0)}
                        icon={<Activity size={24} />}
                        color="bg-amber-500"
                        trend={`${formatNumber(stats.todayTotalBookings || 0)} ${t('admin.bookings') || 'حجز'}`}
                    />
                </div>

                {/* 💰 جدول تفصيل أرباح الوكالات */}
                {stats.agencyBreakdown && stats.agencyBreakdown.length > 0 && (
                    <div className={`glass-panel p-6 rounded-[32px] shadow-lg border mb-8 ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white/80 border-white/60'}`}>
                        <h3 className={`font-black text-xl mb-6 flex items-center gap-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            <div className={`p-2.5 rounded-xl ${isDark ? 'bg-emerald-900/40 text-emerald-400' : 'bg-emerald-100 text-emerald-600'}`}>
                                <TrendingUp size={22} />
                            </div>
                            {t('admin.revenueBreakdown') || 'تفصيل أرباح العمولات'}
                        </h3>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className={`text-xs font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'} border-b ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                                        <th className="text-right py-3 px-4">{t('admin.agencyName') || 'الوكالة'}</th>
                                        <th className="text-center py-3 px-4">{t('admin.totalSales') || 'المبيعات'}</th>
                                        <th className="text-center py-3 px-4">{t('admin.platformRevenue') || 'ربح المنصة'}</th>
                                        <th className="text-center py-3 px-4">{t('admin.commissionRate') || 'العمولة'}</th>
                                        <th className="text-center py-3 px-4">{t('admin.bookings') || 'الحجوزات'}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stats.agencyBreakdown.map((agency, index) => (
                                        <tr key={agency.agencyId} className={`border-b last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${isDark ? 'border-gray-700' : 'border-gray-50'}`}>
                                            <td className="py-4 px-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black ${index === 0 ? 'bg-yellow-100 text-yellow-700' :
                                                        index === 1 ? 'bg-gray-100 text-gray-600' :
                                                            index === 2 ? 'bg-orange-100 text-orange-600' :
                                                                isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-50 text-gray-500'
                                                        }`}>
                                                        {index + 1}
                                                    </div>
                                                    <span className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{agency.agencyName}</span>
                                                </div>
                                            </td>
                                            <td className={`text-center py-4 px-4 font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {formatCurrency(agency.totalSales)}
                                            </td>
                                            <td className="text-center py-4 px-4">
                                                <span className={`font-black px-3 py-1.5 rounded-lg ${isDark ? 'bg-emerald-900/40 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
                                                    {formatCurrency(agency.platformRevenue)}
                                                </span>
                                            </td>
                                            <td className="text-center py-4 px-4">
                                                <span className={`font-bold px-2.5 py-1 rounded-lg ${isDark ? 'bg-purple-900/40 text-purple-400' : 'bg-purple-50 text-purple-600'}`}>
                                                    {agency.commissionRate}%
                                                </span>
                                            </td>
                                            <td className={`text-center py-4 px-4 font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                                {formatNumber(agency.bookingsCount)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className={`font-black ${isDark ? 'bg-gray-700/50 text-white' : 'bg-gray-50 text-gray-900'}`}>
                                        <td className="py-4 px-4">{t('admin.total') || 'الإجمالي'}</td>
                                        <td className="text-center py-4 px-4">{formatCurrency(stats.totalSales || 0)}</td>
                                        <td className="text-center py-4 px-4">
                                            <span className={`px-3 py-1.5 rounded-lg ${isDark ? 'bg-emerald-900/60 text-emerald-300' : 'bg-emerald-100 text-emerald-700'}`}>
                                                {formatCurrency(stats.totalPlatformRevenue || 0)}
                                            </span>
                                        </td>
                                        <td className="text-center py-4 px-4">-</td>
                                        <td className="text-center py-4 px-4">{formatNumber(stats.totalBookings || 0)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                )}

                {/* Tabs */}
                <div className={`flex p-1.5 backdrop-blur-xl border rounded-2xl mb-8 relative shadow-sm max-w-md mx-auto ${isDark ? 'bg-gray-800/80 border-gray-700' : 'bg-white/80 border-white/50'}`}>
                    <button
                        onClick={() => setActiveTab('agencies')}
                        className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all relative z-10 duration-300 flex items-center justify-center gap-2 ${activeTab === 'agencies'
                            ? (isDark ? 'bg-primary text-white shadow-lg shadow-gray-900' : 'bg-gray-900 text-white shadow-lg shadow-gray-200 scale-[1.02]')
                            : (isDark ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50')
                            }`}
                    >
                        <Briefcase size={18} /> {t('admin.agencies')}
                    </button>
                    <button
                        onClick={() => setActiveTab('settings')}
                        className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all relative z-10 duration-300 flex items-center justify-center gap-2 ${activeTab === 'settings'
                            ? (isDark ? 'bg-primary text-white shadow-lg shadow-gray-900' : 'bg-gray-900 text-white shadow-lg shadow-gray-200 scale-[1.02]')
                            : (isDark ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50')
                            }`}
                    >
                        <Settings size={18} /> {t('admin.settings')}
                    </button>
                    <button
                        onClick={() => setActiveTab('notifications')}
                        className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all relative z-10 duration-300 flex items-center justify-center gap-2 ${activeTab === 'notifications'
                            ? (isDark ? 'bg-primary text-white shadow-lg shadow-gray-900' : 'bg-gray-900 text-white shadow-lg shadow-gray-200 scale-[1.02]')
                            : (isDark ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50')
                            }`}
                    >
                        <Bell size={18} /> {t('admin.notifications')}
                    </button>
                    <button
                        onClick={() => setActiveTab('payments')}
                        className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all relative z-10 duration-300 flex items-center justify-center gap-2 ${activeTab === 'payments'
                            ? (isDark ? 'bg-orange-500 text-white shadow-lg shadow-orange-900/50' : 'bg-orange-500 text-white shadow-lg shadow-orange-200 scale-[1.02]')
                            : (isDark ? 'text-gray-400 hover:text-orange-400 hover:bg-gray-700' : 'text-gray-500 hover:text-orange-600 hover:bg-gray-50')
                            }`}
                    >
                        <CheckCircle size={18} /> الإيصالات ({pendingPayments.length})
                    </button>
                </div>

                {activeTab === 'agencies' && (
                    <StaggerContainer className={`glass-panel p-8 rounded-[40px] shadow-xl border relative overflow-hidden ${isDark ? 'bg-gray-800/50 border-gray-700 shadow-gray-900/50' : 'bg-white/80 shadow-purple-100/50 border-white/60'}`}>
                        {/* Decorative Background */}
                        <div className={`absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none opacity-50 ${isDark ? 'bg-primary/20' : 'bg-purple-50'}`}></div>

                        <div className="flex justify-between items-center mb-8 relative z-10">
                            <div>
                                <h3 className={`font-black text-2xl flex items-center gap-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    <div className={`p-2.5 rounded-xl ${isDark ? 'bg-primary/20 text-primary' : 'bg-purple-100 text-primary'}`}>
                                        <Building2 size={24} />
                                    </div>
                                    {t('admin.registeredAgencies')}
                                </h3>
                                <p className={`text-sm font-bold mt-1 mr-14 ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>{t('admin.manageAgencies')}</p>
                            </div>

                            {viewMode === 'list' && (
                                <button
                                    onClick={() => setViewMode('add')}
                                    className="group flex items-center gap-2 bg-gray-900 text-white px-5 py-3 rounded-2xl hover:bg-primary transition-all duration-300 shadow-lg hover:shadow-primary/30 hover:-translate-y-1 dark:bg-primary dark:hover:bg-primary/80"
                                >
                                    <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                                    <span className="font-bold text-sm">{t('admin.addAgency')}</span>
                                </button>
                            )}
                        </div>

                        <div className="relative z-10">
                            {viewMode === 'list' ? (
                                loading ? <ListSkeleton /> : agencies.length === 0 ? (
                                    <EmptyState
                                        icon={<Briefcase size={48} />}
                                        title={t('admin.noAgencies')}
                                        description={t('admin.addFirstAgency')}
                                        action={<Button onClick={() => setViewMode('add')}>{t('admin.addAgency')}</Button>}
                                    />
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {agencies.map(agency => (
                                            <FadeInItem key={agency.agency_id} className={`group p-5 rounded-[24px] border transition-all duration-300 flex justify-between items-start relative overflow-hidden ${agency.status === 'suspended' ? (isDark ? 'bg-red-900/10 border-red-900/30' : 'bg-red-50/50 border-red-100') : (isDark ? 'bg-gray-800 border-gray-700 hover:border-primary/50' : 'bg-white border-gray-100 hover:border-primary/20 hover:shadow-xl hover:shadow-purple-100/50')}`}>
                                                <div className="flex-1 min-w-0 ml-4">
                                                    <h4
                                                        className={`font-bold mb-1 cursor-pointer transition-all ${isDark ? 'text-white' : 'text-gray-900'} ${expandedId === agency.agency_id ? 'whitespace-normal break-words' : 'truncate max-w-[150px]'}`}
                                                        title={agency.name}
                                                        onClick={() => setExpandedId(expandedId === agency.agency_id ? null : agency.agency_id)}
                                                    >
                                                        {agency.name}
                                                    </h4>
                                                    <p className="text-xs text-gray-500 mb-3">{agency.contact_person}</p>
                                                    <div className="flex items-center gap-2 text-xs font-bold text-gray-500 mb-1">
                                                        <Phone size={14} className="text-gray-400" />
                                                        {agency.phone_number}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
                                                        <MapPin size={14} className="text-gray-400" />
                                                        {agency.address}
                                                    </div>
                                                    {/* Commission Rate Control */}
                                                    <div className={`mt-3 flex items-center justify-between p-2 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                                                        <span className={`text-[10px] font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('admin.commission')}</span>
                                                        <div className="flex items-center gap-1">
                                                            <button onClick={() => handleUpdateAgencyCommission(agency.agency_id, Math.max(0, (agency.commissionRate ?? 10) - 1))} className={`w-6 h-6 rounded-lg border flex items-center justify-center text-xs transition-colors ${isDark ? 'bg-gray-800 border-gray-600 text-white hover:bg-gray-700' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>-</button>
                                                            <span className={`font-black text-sm w-8 text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>{agency.commissionRate ?? 10}%</span>
                                                            <button onClick={() => handleUpdateAgencyCommission(agency.agency_id, Math.min(100, (agency.commissionRate ?? 10) + 1))} className={`w-6 h-6 rounded-lg border flex items-center justify-center text-xs transition-colors ${isDark ? 'bg-gray-800 border-gray-600 text-white hover:bg-gray-700' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>+</button>
                                                        </div>
                                                    </div>
                                                    {/* 💰 أرباح المنصة من هذه الوكالة */}
                                                    {stats.agencyBreakdown && (() => {
                                                        const agencyData = stats.agencyBreakdown.find(a => a.agencyId === agency.agency_id);
                                                        if (!agencyData) return null;
                                                        return (
                                                            <div className={`mt-2 grid grid-cols-2 gap-2 p-2 rounded-xl border ${isDark ? 'bg-emerald-900/20 border-emerald-800/30' : 'bg-emerald-50 border-emerald-100'}`}>
                                                                <div className="text-center">
                                                                    <p className={`text-[10px] font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>مبيعات</p>
                                                                    <p className={`font-black text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{formatNumber(agencyData.totalSales)} ج.س</p>
                                                                </div>
                                                                <div className="text-center">
                                                                    <p className={`text-[10px] font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>ربحك</p>
                                                                    <p className={`font-black text-sm ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{formatNumber(agencyData.platformRevenue)} ج.س</p>
                                                                </div>
                                                            </div>
                                                        );
                                                    })()}
                                                    {agency.status === 'suspended' && (
                                                        <div className="mt-2 inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-600 rounded-lg text-[10px] font-bold">
                                                            <Lock size={10} />
                                                            {t('admin.suspended')}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex flex-col gap-2 shrink-0">
                                                    <button
                                                        onClick={() => toggleAgencyStatus(agency.agency_id)}
                                                        className={`p-2 rounded-xl transition-all ${agency.status === 'suspended' ? 'text-red-500 bg-red-100 hover:bg-red-200' : 'text-gray-300 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30'}`}
                                                        title={agency.status === 'suspended' ? t('admin.activate') : t('admin.suspend')}
                                                    >
                                                        {agency.status === 'suspended' ? <Lock size={18} /> : <Unlock size={18} />}
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteAgency(agency.agency_id)}
                                                        className={`p-2 text-gray-300 hover:text-red-500 rounded-xl transition-all ${isDark ? 'hover:bg-red-900/30' : 'hover:bg-red-50'}`}
                                                        title={t('admin.delete')}
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </FadeInItem >
                                        ))}
                                    </div >
                                )
                            ) : (
                                <FadeInItem className="max-w-2xl mx-auto">
                                    <div className={`p-1 rounded-[32px] border shadow-sm mb-6 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                                        <div className={`p-6 rounded-[28px] border mb-4 ${isDark ? 'bg-gray-900/50 border-gray-800' : 'bg-purple-50/50 border-purple-50'}`}>
                                            <h4 className="font-black text-primary mb-6 text-lg flex items-center gap-2">
                                                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-sm text-sm ${isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}`}>1</span>
                                                {t('admin.agencyName')}
                                            </h4>
                                            <div className="space-y-5">
                                                <Input
                                                    label={t('admin.agencyName')}
                                                    value={newAgency.name}
                                                    onChange={e => setNewAgency({ ...newAgency, name: e.target.value })}
                                                    className={`${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white shadow-sm'}`}
                                                    placeholder="Example: Fast Travel"
                                                />
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <Input
                                                        label={t('admin.agencyAddress')}
                                                        value={newAgency.address}
                                                        onChange={e => setNewAgency({ ...newAgency, address: e.target.value })}
                                                        className={`${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white shadow-sm'}`}
                                                        placeholder="City, Street"
                                                        icon={<MapPin size={18} />}
                                                    />
                                                    <Input
                                                        label={t('admin.agencyPhone')}
                                                        value={newAgency.phone}
                                                        onChange={e => setNewAgency({ ...newAgency, phone: e.target.value })}
                                                        className={`${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white shadow-sm'}`}
                                                        placeholder="0912345678"
                                                        icon={<Phone size={18} />}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className={`p-6 rounded-[28px] border ${isDark ? 'bg-gray-900/50 border-gray-800' : 'bg-gray-50 border-gray-100'}`}>
                                            <h4 className={`font-black mb-6 text-lg flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                                                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-sm text-sm ${isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}`}>2</span>
                                                {t('admin.managerAccount')}
                                            </h4>
                                            <div className="space-y-5">
                                                <Input
                                                    label={t('admin.managerName')}
                                                    value={newAgency.contact}
                                                    onChange={e => setNewAgency({ ...newAgency, contact: e.target.value })}
                                                    className={`${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white shadow-sm'}`}
                                                    placeholder="Manager Name"
                                                    icon={<User size={18} />}
                                                />
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <Input
                                                        label={t('admin.managerUsername')}
                                                        value={newAgency.managerUsername}
                                                        onChange={e => setNewAgency({ ...newAgency, managerUsername: e.target.value })}
                                                        className={`${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white shadow-sm'}`}
                                                        placeholder="username"
                                                        icon={<User size={18} />}
                                                    />
                                                    <Input
                                                        label={t('admin.managerPassword')}
                                                        type="password"
                                                        value={newAgency.managerPassword}
                                                        onChange={e => setNewAgency({ ...newAgency, managerPassword: e.target.value })}
                                                        className={`${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white shadow-sm'}`}
                                                        placeholder="••••••"
                                                        icon={<Lock size={18} />}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex gap-4 pt-2">
                                        <Button variant="outline" onClick={() => setViewMode('list')} className={`flex-1 py-4 text-base ${isDark ? 'hover:bg-gray-800 text-white border-gray-700' : 'hover:bg-gray-50'}`}>{t('common.cancel')}</Button>
                                        <Button onClick={handleAddAgency} loading={processing} className="flex-[2] py-4 text-base shadow-xl shadow-purple-200 hover:shadow-purple-300 hover:-translate-y-1 dark:shadow-none">
                                            <CheckCircle size={20} className="mr-2" />
                                            {t('admin.saveAgency')}
                                        </Button>
                                    </div>
                                </FadeInItem>
                            )}
                        </div >
                    </StaggerContainer >
                )}

                {
                    activeTab === 'settings' && (
                        <StaggerContainer className="space-y-6">
                            <FadeInItem className={`glass-panel p-8 rounded-[32px] border shadow-sm ${isDark ? 'bg-gray-800/50 border-gray-700' : 'border-white/60'}`}>
                                <h3 className={`font-black mb-6 flex items-center gap-3 text-xl ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    <div className="p-2.5 bg-blue-100 rounded-xl text-blue-600 shadow-sm"><Settings size={22} /></div>
                                    {t('admin.platformSettings')}
                                </h3>

                                <div className="space-y-8">
                                    <div className={`flex items-center justify-between p-4 rounded-2xl border ${isDark ? 'bg-gray-900/50 border-gray-800' : 'bg-gray-50 border-gray-100'}`}>
                                        <div>
                                            <h4 className={`font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('admin.commission')}</h4>
                                            <p className="text-xs text-gray-500">{t('admin.commissionDesc')}</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <button onClick={() => setCommissionRate(Math.max(0, commissionRate - 1))} className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${isDark ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>-</button>
                                            <span className={`font-black text-xl w-8 text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>{commissionRate}%</span>
                                            <button onClick={() => setCommissionRate(Math.min(100, commissionRate + 1))} className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${isDark ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>+</button>
                                        </div>
                                    </div>

                                    <div className={`flex items-center justify-between p-4 rounded-2xl border ${isDark ? 'bg-gray-900/50 border-gray-800' : 'bg-gray-50 border-gray-100'}`}>
                                        <div>
                                            <h4 className={`font-bold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('admin.maintenance')}</h4>
                                            <p className="text-xs text-gray-500">{t('admin.maintenanceDesc')}</p>
                                        </div>
                                        <button
                                            onClick={() => setMaintenanceMode(!maintenanceMode)}
                                            dir="ltr"
                                            className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 ${maintenanceMode ? 'bg-amber-500' : (isDark ? 'bg-gray-700' : 'bg-gray-200')}`}
                                        >
                                            <div className={`w-6 h-6 bg-white rounded-full shadow-sm transition-transform duration-300 ${maintenanceMode ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                        </button>
                                    </div>

                                    {/* Allow Browsing during Maintenance */}
                                    {maintenanceMode && (
                                        <div className={`flex items-center justify-between p-4 rounded-2xl border ${isDark ? 'bg-emerald-900/20 border-emerald-800/30' : 'bg-emerald-50 border-emerald-100'}`}>
                                            <div>
                                                <h4 className={`font-bold mb-1 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>{t('admin.allowBrowsing')}</h4>
                                                <p className="text-xs text-gray-500">{t('admin.allowBrowsingDesc')}</p>
                                            </div>
                                            <button
                                                onClick={() => setAllowBrowsing(!allowBrowsing)}
                                                dir="ltr"
                                                className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 ${allowBrowsing ? 'bg-emerald-500' : (isDark ? 'bg-gray-700' : 'bg-gray-200')}`}
                                            >
                                                <div className={`w-6 h-6 bg-white rounded-full shadow-sm transition-transform duration-300 ${allowBrowsing ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                            </button>
                                        </div>
                                    )}

                                    <Button onClick={handleSaveSettings} className="w-full py-4 text-lg shadow-xl shadow-blue-200/50 dark:shadow-none">
                                        {t('common.save')}
                                    </Button>
                                </div>
                            </FadeInItem>
                        </StaggerContainer>
                    )
                }

                {
                    activeTab === 'notifications' && (
                        <StaggerContainer className="space-y-6">
                            <FadeInItem className={`glass-panel p-8 rounded-[32px] border shadow-sm ${isDark ? 'bg-gray-800/50 border-gray-700' : 'border-white/60'}`}>
                                <h3 className={`font-black mb-6 flex items-center gap-3 text-xl ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    <div className="p-2.5 bg-red-100 rounded-xl text-red-600 shadow-sm"><Bell size={22} /></div>
                                    {t('admin.sendNotification')}
                                </h3>
                                <div className="space-y-5">
                                    <Input
                                        label={t('admin.notifTitle')}
                                        value={notifTitle}
                                        onChange={e => setNotifTitle(e.target.value)}
                                        placeholder="Example: Important Update"
                                        className={`${isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white'}`}
                                    />
                                    <div>
                                        <label className={`block text-sm font-bold mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{t('admin.notifMessage')}</label>
                                        <textarea
                                            value={notifMessage}
                                            onChange={e => setNotifMessage(e.target.value)}
                                            className={`w-full p-4 rounded-2xl border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none min-h-[120px] ${isDark ? 'bg-gray-900 border-gray-800 text-white placeholer-gray-600' : 'bg-white border-gray-200'}`}
                                            placeholder="..."
                                        ></textarea>
                                    </div>
                                    <Button onClick={handleSendNotification} className="w-full py-4 text-lg shadow-xl shadow-red-200/50 dark:shadow-none">
                                        {t('admin.sendAll')}
                                    </Button>
                                </div>
                            </FadeInItem>
                        </StaggerContainer>
                    )
                }

                {activeTab === 'payments' && (
                    <StaggerContainer className="space-y-6">
                        <FadeInItem className={`glass-panel p-8 rounded-[32px] border shadow-sm ${isDark ? 'bg-gray-800/50 border-gray-700' : 'border-white/60'}`}>
                            <h3 className={`font-black mb-6 flex items-center gap-3 text-xl ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                <div className="p-2.5 bg-orange-100 rounded-xl text-orange-600 shadow-sm"><Activity size={22} /></div>
                                مراجعة إيصالات الدفع اليدوي
                            </h3>
                            
                            {pendingPayments.length === 0 ? (
                                <div className="text-center py-12 text-gray-500 font-bold">
                                    لا توجد إيصالات معلقة تستدعي المراجعة
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {pendingPayments.map(p => (
                                        <div key={p.id} className={`p-5 rounded-2xl border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-100'}`}>
                                            <div className="flex justify-between items-start mb-4">
                                                <div>
                                                    <p className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                                        حجز #{p.reservationId.slice(-6)}
                                                    </p>
                                                    <p className="text-xs text-gray-400 mt-1">
                                                        {p.reservation?.trip?.origin} <ArrowRight size={12} className="inline opacity-50"/> {p.reservation?.trip?.destination}
                                                    </p>
                                                    <p className="text-xs text-secondary mt-1 font-bold">
                                                        {p.reservation?.user?.fullName} - {p.reservation?.user?.phone}
                                                    </p>
                                                </div>
                                                <div className="bg-orange-100 text-orange-600 px-3 py-1 rounded-lg text-xs font-bold">
                                                    بانتظار الموافقة
                                                </div>
                                            </div>
                                            
                                            <a href={`http://localhost:4000${p.receiptUrl}`} target="_blank" rel="noreferrer" className="block w-full h-48 bg-gray-100 dark:bg-gray-800 rounded-xl mb-4 overflow-hidden border border-dashed border-gray-300 dark:border-gray-700 group hover:opacity-90 transition-opacity relative">
                                                <img 
                                                    src={`http://localhost:4000${p.receiptUrl}`} 
                                                    alt="Receipt" 
                                                    className="w-full h-full object-cover" 
                                                />
                                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity">
                                                    <Search size={24} className="mb-2" />
                                                    <span className="text-sm font-bold">تكبير الصورة</span>
                                                </div>
                                            </a>
                                            
                                            <div className="flex gap-3">
                                                <Button variant="outline" onClick={() => handleRejectPayment(p.id)} className={`flex-1 border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/30`}>
                                                    رفض وإلغاء
                                                </Button>
                                                <Button onClick={() => handleApprovePayment(p.id)} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-200">
                                                    اعتماد وتأكيد الدفع
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </FadeInItem>
                    </StaggerContainer>
                )}

            </PageTransition >
        </PageContainer>
    );
}
