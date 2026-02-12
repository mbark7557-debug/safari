import React from 'react';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label: string;
    children: React.ReactNode;
}

export const Select: React.FC<SelectProps> = ({ label, children, className, ...props }) => {
    const { isDark } = useTheme();
    const { dir } = useLanguage();
    const isRTL = dir === 'rtl';

    const baseClasses = isDark
        ? 'bg-slate-800/80 border-slate-600 hover:border-slate-500 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/20'
        : 'bg-gray-50/50 border-gray-200 hover:border-gray-300 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 focus-within:bg-white';

    const textClasses = isDark ? 'text-white' : 'text-gray-900';
    const labelClasses = isDark ? 'text-gray-300' : 'text-gray-500';
    const iconClasses = isDark ? 'text-gray-400' : 'text-gray-400';

    return (
        <div className={`space-y-1.5 group ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className={`text-xs font-bold ${labelClasses} mr-1 group-focus-within:text-primary transition-colors`}>{label}</label>
            <div className={`relative backdrop-blur-sm rounded-2xl border transition-all duration-300 ${baseClasses}`}>
                <select
                    className={`w-full bg-transparent p-4 outline-none ${textClasses} font-bold appearance-none text-sm ${className || ''}`}
                    dir={isRTL ? 'rtl' : 'ltr'}
                    {...props}
                >
                    {children}
                </select>
                <div className={`absolute ${isRTL ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 pointer-events-none ${iconClasses}`}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
                </div>
            </div>
        </div>
    );
};
