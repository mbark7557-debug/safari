import React from 'react';
import { TrendingUp } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

export const RevenueChart: React.FC<{ data: number[] }> = ({ data }) => {
    const { t } = useLanguage();
    const { isDark } = useTheme();
    const max = Math.max(...data, 100);
    const days = [t('weekDays.sun'), t('weekDays.mon'), t('weekDays.tue'), t('weekDays.wed'), t('weekDays.thu'), t('weekDays.fri'), t('weekDays.sat')];

    return (
        <div className={`glass-panel p-6 rounded-[32px] mb-6 animate-slide-up border relative overflow-hidden ${isDark ? 'border-slate-700 bg-slate-800/80' : 'border-white/60'}`}>
            <div className={`absolute top-0 left-0 w-full h-full pointer-events-none ${isDark ? 'bg-gradient-to-b from-slate-700/20 to-transparent' : 'bg-gradient-to-b from-white/40 to-transparent'}`}></div>
            <div className="flex justify-between items-center mb-8 relative z-10">
                <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl shadow-sm ${isDark ? 'bg-emerald-900/40 text-emerald-400' : 'bg-emerald-100 text-emerald-600'}`}>
                        <TrendingUp size={20} />
                    </div>
                    <div>
                        <h3 className={`font-black text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('revenueChart.weeklyRevenue')}</h3>
                        <p className={`text-xs font-bold ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>{t('revenueChart.financialOverview')}</p>
                    </div>
                </div>
                <span className={`text-[10px] font-black px-3 py-1.5 rounded-full flex items-center gap-1 border ${isDark ? 'text-emerald-400 bg-emerald-900/30 border-emerald-800' : 'text-emerald-600 bg-emerald-50 border-emerald-100'}`}>
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                    {t('revenueChart.updatedNow')}
                </span>
            </div>
            <div className="flex items-end justify-between gap-2 sm:gap-4 h-48 px-2 relative z-10">
                {data.map((val, i) => (
                    <div key={i} className="flex flex-col items-center gap-2 flex-1 group">
                        {/* القيمة فوق العمود - دائماً مرئية */}
                        <span className={`text-[9px] sm:text-[10px] font-black ${val > 0 ? 'text-primary' : (isDark ? 'text-gray-500' : 'text-gray-400')}`}>
                            {val > 0 ? val.toLocaleString() : '-'}
                        </span>
                        <div className="w-full relative flex items-end h-full">
                            <div
                                className={`w-full bg-gradient-to-t from-primary to-purple-400 rounded-t-xl transition-all duration-500 ${isDark ? 'shadow-md shadow-purple-900/30' : 'shadow-md shadow-purple-200/50'}`}
                                style={{ height: val > 0 ? `${Math.max((val / max) * 100, 8)}%` : '4%', opacity: val > 0 ? 1 : 0.3 }}
                            />
                        </div>
                        <span className={`text-[9px] sm:text-[10px] font-bold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                            {days[i]}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};
