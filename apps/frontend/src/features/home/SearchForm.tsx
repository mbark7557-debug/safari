import React, { useState } from 'react';
import { MapPin, Calendar, Search, ArrowDownUp } from 'lucide-react';
import { CITY_KEYS } from '../../constants';
import { Button } from '../../components/Common';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

export const SearchForm: React.FC<{ onSearch: (criteria: any) => void, initialTo?: string }> = ({ onSearch, initialTo }) => {
    const { t } = useLanguage();
    const { isDark } = useTheme();
    const [from, setFrom] = useState('khartoum');
    const [to, setTo] = useState(initialTo || 'wad_madani');
    const [date, setDate] = useState('');

    const quickDestinations = ['port_sudan', 'atbara', 'wad_madani', 'kassala'];

    return (
        <div className={`glass-panel rounded-[32px] p-6 relative overflow-visible mb-8 animate-slide-up border ${isDark ? 'shadow-xl shadow-slate-950/50 border-slate-700 bg-slate-800/80' : 'shadow-xl shadow-purple-100/50 border-white/60 bg-white/30'}`} style={{ animationDelay: '0.1s' }}>
            <div className="absolute top-0 right-0 w-40 h-40 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl -ml-10 -mb-10 pointer-events-none"></div>

            <h2 className={`text-3xl font-black mb-6 leading-tight relative z-10 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                <span className={isDark ? 'text-purple-400' : 'text-purple-700'}>{t('app.name')}</span>
                <span>{t('app.tagline')} ؟</span>
            </h2>

            <div className="space-y-4 relative z-10">
                {/* From & To Fields Container */}
                <div className="relative">
                    <div className="space-y-3">
                        {/* FROM Field */}
                        <div className={`p-4 rounded-2xl border transition-colors group ${isDark ? 'bg-slate-900/40 border-slate-600 hover:border-primary/50' : 'bg-white/80 border-white hover:border-primary/30 backdrop-blur-sm shadow-sm'}`}>
                            <label className={`block text-[10px] font-bold mb-1 uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>{t('home.from')}</label>
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg transition-colors ${isDark ? 'bg-primary/20 text-primary' : 'bg-purple-50 text-primary group-hover:bg-primary group-hover:text-white'}`}><MapPin size={18} /></div>
                                <select value={from} onChange={e => setFrom(e.target.value)} className={`w-full bg-transparent font-black outline-none text-base appearance-none cursor-pointer ${isDark ? 'text-white' : 'text-gray-800'} [&>option]:text-gray-900 [&>option]:bg-white`}>
                                    {CITY_KEYS.map(c => <option key={c} value={c}>{t(`cities.${c}`)}</option>)}
                                </select>
                            </div>
                        </div>

                        {/* Swap Button - Centered between fields */}
                        <div className="flex justify-center -my-1 relative z-20">
                            <button
                                onClick={() => { const temp = from; setFrom(to); setTo(temp); }}
                                className={`p-2.5 rounded-full shadow-lg border cursor-pointer hover:scale-110 transition-all ${isDark ? 'bg-slate-700 border-slate-600 hover:bg-primary hover:border-primary' : 'bg-white border-gray-100 hover:bg-primary hover:border-primary'}`}
                            >
                                <ArrowDownUp size={16} className={`${isDark ? 'text-primary' : 'text-primary'} hover:text-white transition-colors`} />
                            </button>
                        </div>

                        {/* TO Field */}
                        <div className={`p-4 rounded-2xl border transition-colors group ${isDark ? 'bg-slate-900/40 border-slate-600 hover:border-primary/50' : 'bg-white/80 border-white hover:border-primary/30 backdrop-blur-sm shadow-sm'}`}>
                            <label className={`block text-[10px] font-bold mb-1 uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>{t('home.to')}</label>
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg transition-colors ${isDark ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-50 text-orange-500 group-hover:bg-orange-500 group-hover:text-white'}`}><MapPin size={18} /></div>
                                <select value={to} onChange={e => setTo(e.target.value)} className={`w-full bg-transparent font-black outline-none text-base appearance-none cursor-pointer ${isDark ? 'text-white' : 'text-gray-800'} [&>option]:text-gray-900 [&>option]:bg-white`}>
                                    {CITY_KEYS.map(c => <option key={c} value={c}>{t(`cities.${c}`)}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Destinations */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar py-2 snap-x snap-mandatory">
                    {quickDestinations.map(d => (
                        <button
                            key={d}
                            onClick={() => setTo(d)}
                            className={`text-[10px] font-bold px-4 py-2 rounded-full transition-all whitespace-nowrap border snap-center ${to === d
                                    ? (isDark ? 'bg-primary text-white border-primary shadow-lg shadow-primary/30' : 'bg-gray-900 text-white border-gray-900 shadow-lg shadow-gray-200 scale-105')
                                    : (isDark ? 'bg-slate-700/50 text-gray-300 border-slate-600 hover:border-primary hover:text-primary' : 'bg-white/80 text-gray-500 border-gray-100 hover:border-primary/30 hover:text-primary')
                                }`}
                        >
                            {t(`cities.${d}`)}
                        </button>
                    ))}
                </div>

                {/* Date Field */}
                <div className={`p-4 rounded-2xl border transition-colors group flex items-center gap-3 ${isDark ? 'bg-slate-900/40 border-slate-600 hover:border-primary/50' : 'bg-white/80 border-white hover:border-primary/30 backdrop-blur-sm shadow-sm'}`}>
                    <div className={`p-2 rounded-lg transition-colors ${isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white'}`}><Calendar size={18} /></div>
                    <div className="flex-1">
                        <label className={`block text-[10px] font-bold mb-0.5 uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>{t('home.date')}</label>
                        <input
                            type="date"
                            min={new Date().toISOString().split('T')[0]}
                            value={date}
                            onChange={e => setDate(e.target.value)}
                            className={`bg-transparent w-full outline-none text-sm font-black h-full ${isDark ? 'text-white [color-scheme:dark]' : 'text-gray-800'}`}
                        />
                    </div>
                </div>

                {/* Search Button */}
                <Button
                    onClick={() => onSearch({ from, to, date })}
                    className={`w-full py-4 text-base hover:-translate-y-1 ${isDark ? 'shadow-xl shadow-primary/20' : 'shadow-xl shadow-purple-200 hover:shadow-purple-300'}`}
                >
                    <Search size={20} />
                    {t('home.searchButton')}
                </Button>
            </div>
        </div>
    );
};
