import React from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { useLanguage } from '../i18n';
import { useTheme } from '../contexts/ThemeContext';
import { Button } from './Common';

interface MaintenanceScreenProps {
    onRetry: () => void;
}

export const MaintenanceScreen: React.FC<MaintenanceScreenProps> = ({ onRetry }) => {
    const { t, language } = useLanguage();
    const { isDark } = useTheme();

    return (
        <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 text-center transition-colors ${isDark ? 'bg-slate-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 animate-pulse ${isDark ? 'bg-amber-900/30 text-amber-500' : 'bg-amber-100 text-amber-600'}`}>
                <ShieldAlert size={48} />
            </div>

            <h1 className="text-3xl font-black mb-4">
                {language === 'ar' ? 'نمط الصيانة' : 'Maintenance Mode'}
            </h1>

            <p className={`text-lg mb-8 max-w-md font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {language === 'ar'
                    ? 'نحن نقوم ببعض التحسينات حالياً لخدمتكم بشكل أفضل. سنعود قريباً جداً!'
                    : 'We are currently performing some improvements to serve you better. We will be back very soon!'}
            </p>

            <Button onClick={onRetry} className="py-4 px-8 text-lg flex items-center gap-2">
                <RefreshCw size={20} />
                {t('common.retry')}
            </Button>

            <div className={`absolute bottom-8 text-xs font-bold ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                Safarak System &copy; {new Date().getFullYear()}
            </div>
        </div>
    );
};
