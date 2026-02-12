import React from 'react';
import { Settings, Clock, Phone } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n';
import { useTheme } from '../contexts/ThemeContext';

export const MaintenancePage: React.FC = () => {
    const { t } = useLanguage();
    const { isDark } = useTheme();

    return (
        <div className={`min-h-screen flex flex-col items-center justify-center p-6 text-center ${isDark ? 'bg-slate-900' : 'bg-gray-50'}`}>
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-10 rounded-[40px] shadow-2xl max-w-lg w-full border relative overflow-hidden ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-100'}`}
            >
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-400 to-orange-500"></div>

                <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8 text-amber-500 shadow-inner ${isDark ? 'bg-amber-900/30' : 'bg-amber-50'}`}>
                    <Settings size={48} className="animate-spin-slow" />
                </div>

                <h1 className={`text-3xl font-black mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('maintenance.title')}</h1>
                <p className={`text-lg mb-8 leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {t('maintenance.message')}
                </p>

                <div className="flex flex-col gap-4">
                    <div className={`flex items-center gap-4 p-4 rounded-2xl ${isDark ? 'bg-slate-900/50' : 'bg-gray-50'}`}>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${isDark ? 'bg-slate-800 text-gray-500' : 'bg-white text-gray-400'}`}>
                            <Clock size={20} />
                        </div>
                        <div className="text-right">
                            <h3 className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('maintenance.estimatedTime')}</h3>
                            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{t('maintenance.lessThanHour')}</p>
                        </div>
                    </div>

                    <div className={`flex items-center gap-4 p-4 rounded-2xl ${isDark ? 'bg-slate-900/50' : 'bg-gray-50'}`}>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${isDark ? 'bg-slate-800 text-gray-500' : 'bg-white text-gray-400'}`}>
                            <Phone size={20} />
                        </div>
                        <div className="text-right">
                            <h3 className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('maintenance.emergency')}</h3>
                            <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{t('maintenance.contactSupport')}</p>
                        </div>
                    </div>
                </div>
            </motion.div>

            <div className="mt-8 flex flex-col items-center gap-2">
                <p className="text-gray-400 text-sm font-medium">Safarak System v2.0</p>
                <Link to="/auth" className="text-xs text-gray-300 hover:text-primary transition-colors">Admin Access</Link>
            </div>
        </div>
    );
};
