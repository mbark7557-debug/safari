import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, Users, Coins, Plus, Trash2, UserPlus, FileText, User, Settings, Bus } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { StorageService } from '../../services/storage';
import { User as UserType } from '../../types';
import { Input, Button, ListSkeleton, EmptyState } from '../../components/Common';
import { StatCard } from '../../components/StatCard';
import { StaggerContainer, FadeInItem } from '../../components/ui/Motion';
import { RevenueChart } from './RevenueChart';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';
import { formatNumber } from '../../utils/format';

import { SudaneseLicensePlateInput } from '../../components/SudaneseLicensePlateInput';

export const ManagerDashboard: React.FC<{ agencyId: string }> = ({ agencyId }) => {
    const { showToast } = useToast();
    const { t } = useLanguage();
    const { isDark } = useTheme();
    const [searchParams, setSearchParams] = useSearchParams();
    const tab = (searchParams.get('managerTab') as 'reports' | 'staff') || 'reports';

    const setTab = (t: string) => {
        setSearchParams(prev => {
            prev.set('managerTab', t);
            return prev;
        });
    };
    const [staff, setStaff] = useState<UserType[]>([]);
    const [staffLoading, setStaffLoading] = useState(false);
    const [newUser, setNewUser] = useState({ name: '', username: '', password: '', bankAccountNumber: '' });

    const [processing, setProcessing] = useState(false);

    // Stats & Employee Performance
    const [stats, setStats] = useState({
        revenue: [0, 0, 0, 0, 0, 0, 0],
        totalRevenue: 0,
        totalTrips: 0,
        occupancyRate: 0,
        revenuePerRoute: [] as { name: string, value: number }[],
        topEmployees: [] as any[]
    });

    useEffect(() => {
        if (tab === 'staff') loadStaff();
        if (tab === 'reports') loadStats();
    }, [tab]);

    const loadStaff = async () => {
        setStaffLoading(true);
        try {
            const employees = await StorageService.getAgencyEmployees(agencyId);
            setStaff(employees);
        } catch (e) {
            showToast(t('managerDashboard.staffLoadFailed'), 'error');
        }
        setStaffLoading(false);
    }

    const loadStats = async () => {
        const data = await StorageService.getAgencyStats(agencyId);
        console.log('📊 Raw Agency Stats:', data); // Debug log

        // تحويل بيانات الموظفين من Backend format إلى UI format
        const mappedEmployees = (data?.topEmployees || []).map((emp: any) => ({
            name: emp.name,
            amount: emp.totalSales || 0, // totalSales → amount
            bookings: emp.bookingsCount || 0,
            todaySales: emp.todaySales || 0,
        }));

        // تحويل بيانات المسارات من Backend format إلى UI format
        const mappedRoutes = (data?.topRoutes || []).map((route: any) => ({
            name: route.name,
            value: route.sales || 0, // sales → value
            bookings: route.bookings || 0,
        }));

        // Map backend data to UI state with safety checks
        setStats({
            revenue: data?.dailySales || data?.revenue || [0, 0, 0, 0, 0, 0, 0],
            totalRevenue: data?.totalSales || data?.totalRevenue || 0,
            totalTrips: data?.totalTrips || 0,
            occupancyRate: data?.occupancyRate || 0,
            revenuePerRoute: mappedRoutes,
            topEmployees: mappedEmployees,
            // حقول جديدة
            platformFee: data?.platformFee || 0,
            netProfit: data?.netProfit || 0,
            todaySales: data?.todaySales || 0,
            todayBookings: data?.todayBookings || 0,
            totalBookings: data?.totalBookings || 0,
            commissionRate: data?.commissionRate || 10,
            recentGrowth: data?.recentGrowth || 0,
            activeTrips: data?.activeTrips || 0,
        } as any);
    }

    const handleAddStaff = async () => {
        if (!newUser.name || !newUser.username || !newUser.password) {
            showToast(t('toastMessages.fillAllFields'), 'error');
            return;
        }
        if (newUser.password.length < 6) {
            showToast(t('validation.passwordMinLength'), 'error');
            return;
        }
        if (/\s/.test(newUser.username)) {
            showToast(t('validation.usernameNoSpaces'), 'error');
            return;
        }
        setProcessing(true);
        try {
            await StorageService.addEmployee({
                user_id: 'u-' + Date.now(),
                full_name: newUser.name,
                username: newUser.username,
                email: `${newUser.username}@agency.com`,
                role: 'employee',
                agency_id: agencyId,
                password: newUser.password,
                wallet_balance: 0,
                bankAccountNumber: newUser.bankAccountNumber
            } as any);
            showToast(t('managerDashboard.employeeAdded'), 'success');
            setNewUser({ name: '', username: '', password: '', bankAccountNumber: '' });
            loadStaff();
        } catch (error: any) {
            showToast(error.message || t('managerDashboard.addError'), 'error');
        } finally {
            setProcessing(false);
        }
    }

    const handleRemoveStaff = async (id: string) => {
        if (!window.confirm(t('managerDashboard.confirmDeleteEmployee'))) return;
        try {
            await StorageService.removeEmployee(id);
            showToast(t('managerDashboard.employeeDeleted'), 'success');
            loadStaff();
        } catch (e: any) {
            showToast(e.message || t('managerDashboard.deleteFailed'), 'error');
        }
    }

    return (
        <div className="p-6">
            {/* Tabs */}
            <div className={`flex p-1.5 backdrop-blur-xl border rounded-2xl mb-8 relative shadow-sm max-w-md mx-auto ${isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-white/80 border-white/50'}`}>
                <button
                    onClick={() => setTab('reports')}
                    className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all relative z-10 duration-300 flex items-center justify-center gap-2 ${tab === 'reports'
                        ? (isDark ? 'bg-primary text-white shadow-lg' : 'bg-gray-900 text-white shadow-lg shadow-gray-200 scale-[1.02]')
                        : (isDark ? 'text-gray-400 hover:text-gray-200 hover:bg-slate-700' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50')
                        }`}
                >
                    <FileText size={18} /> {t('managerDashboard.reports')}
                </button>
                <button
                    onClick={() => setTab('staff')}
                    className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all relative z-10 duration-300 flex items-center justify-center gap-2 ${tab === 'staff'
                        ? (isDark ? 'bg-primary text-white shadow-lg' : 'bg-gray-900 text-white shadow-lg shadow-gray-200 scale-[1.02]')
                        : (isDark ? 'text-gray-400 hover:text-gray-200 hover:bg-slate-700' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50')
                        }`}
                >
                    <Users size={18} /> {t('managerDashboard.staff')}
                </button>
            </div>

            {tab === 'reports' && (
                <StaggerContainer className="space-y-6">
                    {/* بطاقات الإحصائيات الرئيسية */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <FadeInItem>
                            <StatCard
                                title={t('managerDashboard.totalSales') || 'إجمالي المبيعات'}
                                value={(stats.totalRevenue || 0).toLocaleString()}
                                icon={<Coins size={24} />}
                                color="bg-blue-600"
                                trend={`${formatNumber((stats as any).totalBookings || 0)} ${t('managerDashboard.bookings') || 'حجز'}`}
                            />
                        </FadeInItem>
                        <FadeInItem>
                            <StatCard
                                title={t('managerDashboard.netProfit') || 'صافي الربح'}
                                value={((stats as any).netProfit || stats.totalRevenue || 0).toLocaleString()}
                                icon={<Activity size={24} />}
                                color="bg-emerald-600"
                                trend={(stats as any).recentGrowth ? `${(stats as any).recentGrowth > 0 ? '+' : ''}${(stats as any).recentGrowth}%` : undefined}
                            />
                        </FadeInItem>
                        <FadeInItem>
                            <StatCard
                                title={t('managerDashboard.platformFee') || 'عمولة المنصة'}
                                value={((stats as any).platformFee || 0).toLocaleString()}
                                icon={<Coins size={24} />}
                                color="bg-amber-600"
                                trend={`${(stats as any).commissionRate || 10}%`}
                            />
                        </FadeInItem>
                        <FadeInItem>
                            <StatCard
                                title={t('managerDashboard.todaySales') || 'مبيعات اليوم'}
                                value={((stats as any).todaySales || 0).toLocaleString()}
                                icon={<Users size={24} />}
                                color="bg-purple-600"
                                trend={`${(stats as any).todayBookings || 0} ${t('managerDashboard.bookings') || 'حجز'}`}
                            />
                        </FadeInItem>
                    </div>

                    {/* صف ثاني: نسبة الإشغال وأفضل مسار */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FadeInItem>
                            <StatCard
                                title={t('managerDashboard.occupancyRate')}
                                value={`${stats.occupancyRate || 0}%`}
                                icon={<Bus size={24} />}
                                color="bg-indigo-600"
                                trend={(stats.occupancyRate || 0) > 50 ? t('managerDashboard.good') : t('managerDashboard.low')}
                            />
                        </FadeInItem>
                        <FadeInItem>
                            <StatCard
                                title={t('managerDashboard.activeTrips') || 'الرحلات النشطة'}
                                value={((stats as any).activeTrips || stats.totalTrips || 0).toString()}
                                icon={<Activity size={24} />}
                                color="bg-cyan-600"
                            />
                        </FadeInItem>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <FadeInItem>
                            <RevenueChart data={stats.revenue} />
                        </FadeInItem>

                        <FadeInItem className={`glass-panel p-6 rounded-[32px] border shadow-sm ${isDark ? 'border-slate-700 bg-slate-800/80' : 'border-white/60'}`}>
                            <h3 className={`font-black mb-4 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                <div className={`p-2 rounded-lg ${isDark ? 'bg-emerald-900/40 text-emerald-400' : 'bg-emerald-100 text-emerald-600'}`}><Coins size={18} /></div>
                                {t('managerDashboard.revenueByRoute')}
                            </h3>
                            <div className="space-y-3">
                                {stats.revenuePerRoute.length === 0 ? (
                                    <p className="text-gray-400 text-sm text-center py-4">{t('managerDashboard.noSufficientData')}</p>
                                ) : stats.revenuePerRoute.slice(0, 5).map((r, i) => (
                                    <div key={i} className="flex items-center gap-3">
                                        <div className="flex-1">
                                            <div className="flex justify-between mb-1">
                                                <span className={`text-xs font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{r.name}</span>
                                                <span className={`text-xs font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{r.value.toLocaleString()} {t('currency.sdgShort')}</span>
                                            </div>
                                            <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-700' : 'bg-gray-100'}`}>
                                                <div className="h-full bg-primary rounded-full" style={{ width: `${(r.value / stats.totalRevenue) * 100}%` }}></div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </FadeInItem>
                    </div>

                    <FadeInItem className={`glass-panel p-8 rounded-[32px] border shadow-sm ${isDark ? 'border-slate-700 bg-slate-800/80' : 'border-white/60'}`}>
                        <h3 className={`font-black mb-6 flex items-center gap-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            <div className={`p-2.5 rounded-xl shadow-sm ${isDark ? 'bg-amber-900/40 text-amber-400' : 'bg-amber-100 text-amber-600'}`}><Activity size={20} /></div>
                            {t('managerDashboard.employeePerformance')}
                        </h3>
                        <div className="space-y-4">
                            {stats.topEmployees.length === 0 ? (
                                <div className={`text-center py-8 rounded-2xl border border-dashed ${isDark ? 'bg-slate-700/50 border-slate-600' : 'bg-gray-50 border-gray-200'}`}>
                                    <p className="text-gray-400 font-bold">{t('managerDashboard.noSalesYet')}</p>
                                </div>
                            ) : stats.topEmployees.map((emp, i) => (
                                <FadeInItem key={i} className={`flex justify-between items-center p-5 rounded-2xl border hover:border-primary/20 hover:shadow-md transition-all group ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-100'}`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shadow-sm transition-transform group-hover:scale-110 ${i === 0 ? (isDark ? 'bg-yellow-900/40 text-yellow-400' : 'bg-yellow-100 text-yellow-600') : i === 1 ? (isDark ? 'bg-slate-700 text-gray-300' : 'bg-gray-100 text-gray-600') : (isDark ? 'bg-orange-900/40 text-orange-400' : 'bg-orange-50 text-orange-600')}`}>
                                            {i + 1}
                                        </div>
                                        <span className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{emp.name}</span>
                                    </div>
                                    <span className={`font-black text-primary px-4 py-2 rounded-xl ${isDark ? 'bg-purple-900/30' : 'bg-purple-50'}`}>{emp.amount.toLocaleString()} {t('currency.sdgShort')}</span>
                                </FadeInItem>
                            ))}
                        </div>
                    </FadeInItem>
                </StaggerContainer>
            )
            }

            {
                tab === 'staff' && (
                    <StaggerContainer className="space-y-6">
                        <FadeInItem className={`glass-panel p-8 rounded-[32px] border shadow-sm ${isDark ? 'border-slate-700 bg-slate-800/80' : 'border-white/60'}`}>
                            <h3 className={`font-black mb-6 flex items-center gap-3 text-xl ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                <div className={`p-2.5 rounded-xl shadow-sm ${isDark ? 'bg-purple-900/40 text-purple-400' : 'bg-purple-100 text-primary'}`}><UserPlus size={20} /></div>
                                {t('managerDashboard.addNewEmployee')}
                            </h3>
                            <div className="space-y-5">
                                <Input label={t('auth.fullName')} value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })} placeholder={t('managerDashboard.fullNamePlaceholder')} icon={<User size={18} />} />
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <Input label={t('auth.username')} value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })} placeholder="username" icon={<User size={18} />} />
                                    <Input label={t('auth.password')} type="password" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} placeholder="••••••" icon={<Settings size={18} />} />
                                </div>
                                <Input label="رقم الحساب البنكي (اختياري)" value={newUser.bankAccountNumber} onChange={e => setNewUser({ ...newUser, bankAccountNumber: e.target.value })} placeholder="أدخل رقم الحساب لتحويل الحجوزات" icon={<Coins size={18} />} />
                                <Button onClick={handleAddStaff} loading={processing} className={`w-full py-4 text-base hover:-translate-y-1 ${isDark ? 'shadow-xl shadow-primary/20' : 'shadow-xl shadow-purple-200 hover:shadow-purple-300'}`}>
                                    <Plus size={20} className="mr-2" />
                                    {t('managerDashboard.addToSystem')}
                                </Button>
                            </div>
                        </FadeInItem>

                        <FadeInItem>
                            <h3 className={`font-black mb-4 px-2 flex items-center gap-2 text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                <Users size={20} className="text-gray-400" /> {t('managerDashboard.employeeList')}
                            </h3>
                            {staffLoading ? <ListSkeleton /> : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {staff.map(s => (
                                        <FadeInItem key={s.user_id} className={`glass-card p-5 rounded-[24px] border flex justify-between items-center hover:scale-[1.02] hover:shadow-lg transition-all group ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-white/60'}`}>
                                            <div className="flex items-center gap-4">
                                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-primary font-black text-xl shadow-sm border group-hover:scale-110 transition-transform ${isDark ? 'bg-gradient-to-br from-purple-900/40 to-slate-800 border-purple-800/50' : 'bg-gradient-to-br from-purple-50 to-white border-purple-50'}`}>
                                                    {s.full_name.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className={`font-black text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{s.full_name}</p>
                                                    <p className={`text-xs font-bold text-gray-400 mt-1 px-2 py-0.5 rounded-lg w-fit ${isDark ? 'bg-slate-700' : 'bg-gray-50'}`}>@{s.username}</p>
                                                </div>
                                            </div>
                                            <button onClick={() => handleRemoveStaff(s.user_id)} className={`p-3 text-gray-300 hover:text-red-500 rounded-xl transition-all opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 ${isDark ? 'hover:bg-red-900/30' : 'hover:bg-red-50'}`}><Trash2 size={20} /></button>
                                        </FadeInItem>
                                    ))}
                                    {staff.length === 0 && (
                                        <div className="col-span-full">
                                            <EmptyState title={t('managerDashboard.noEmployees')} description={t('managerDashboard.addEmployeesDesc')} icon={<Users size={40} />} />
                                        </div>
                                    )}
                                </div>
                            )}
                        </FadeInItem>
                    </StaggerContainer>
                )
            }
        </div >
    );
};
