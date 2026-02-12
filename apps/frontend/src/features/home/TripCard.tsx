import React from 'react';
import { Star } from 'lucide-react';
import { Trip } from '../../types';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';
import { formatMoney } from '../../utils/formatMoney';

const TripCardComponent: React.FC<{ trip: Trip, onClick: () => void }> = ({ trip, onClick }) => {
    const { t, language } = useLanguage();
    const { isDark } = useTheme();

    return (
        <div onClick={onClick} className={`p-5 rounded-[28px] active:scale-[0.98] transition-all cursor-pointer group border relative overflow-hidden mb-4 shadow-sm hover:shadow-xl ${isDark ? 'bg-slate-800 border-slate-700 hover:border-slate-600' : 'bg-white border-gray-100 hover:border-primary/30 hover:shadow-purple-100/50'}`}>
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

            <div className="relative z-10">
                <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-inner ${isDark ? 'bg-slate-700' : 'bg-gray-50'}`}>
                            🚌
                        </div>
                        <div>
                            <h3 className={`font-black text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{trip.agency?.name}</h3>
                            <div className={`flex items-center gap-1.5 text-xs font-bold ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>
                                <span className={`px-2 py-0.5 rounded-md ${isDark ? 'bg-slate-700 text-gray-300' : 'bg-gray-100 text-gray-500'}`}>{trip.bus?.model}</span>
                                {trip.bus?.layout === 'vip' && <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-md flex items-center gap-1"><Star size={10} fill="currentColor" /> VIP</span>}
                            </div>
                        </div>
                    </div>
                    <div className="text-left">
                        <span className="font-black text-xl text-primary block">{formatMoney(trip.price, { showCurrency: true, locale: language })}</span>
                    </div>
                </div>

                <div className={`flex items-center justify-between rounded-2xl p-3 border transition-colors ${isDark ? 'bg-slate-700/50 border-slate-600 group-hover:bg-slate-700' : 'bg-gray-50 border-gray-100 group-hover:bg-white group-hover:border-purple-50'}`}>
                    <div className="text-center">
                        <p className={`text-sm font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{new Date(trip.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        <p className={`text-[10px] font-bold ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>{t('trips.departure')}</p>
                    </div>
                    <div className="flex-1 px-4 flex flex-col items-center">
                        <div className={`w-full h-[2px] relative my-1 ${isDark ? 'bg-slate-600' : 'bg-gray-200'}`}>
                            <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${isDark ? 'bg-slate-500' : 'bg-gray-300'}`}></div>
                            <div className={`absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${isDark ? 'bg-slate-500' : 'bg-gray-300'}`}></div>
                            <div className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-2 text-[10px] font-bold ${isDark ? 'bg-slate-800 text-gray-400' : 'bg-gray-50 text-gray-400'}`}>4 {t('trips.duration')}</div>
                        </div>
                    </div>
                    <div className="text-center">
                        <p className={`text-sm font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{new Date(trip.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        <p className={`text-[10px] font-bold ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>{t('trips.arrival')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const TripCard = React.memo(TripCardComponent);
