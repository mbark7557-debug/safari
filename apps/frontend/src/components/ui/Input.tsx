import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({ label, error, icon, className, ...props }) => {
    const { dir } = useLanguage();
    const isRTL = dir === 'rtl';

    return (
        <div className={`space-y-1.5 group ${isRTL ? 'text-right' : 'text-left'}`}>
            {label && <label className="text-xs font-bold text-gray-500 dark:text-gray-400 mr-1 group-focus-within:text-primary transition-colors">{label}</label>}
            <div className={`relative flex items-center backdrop-blur-sm rounded-2xl border transition-all duration-300 
                ${error
                    ? 'border-red-400 ring-2 ring-red-100 bg-red-50/50 dark:ring-red-900/50 dark:bg-red-900/30'
                    : 'bg-gray-50/50 dark:bg-slate-800/80 border-gray-200 dark:border-slate-600 hover:border-gray-300 dark:hover:border-slate-500 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 dark:focus-within:ring-primary/30 focus-within:bg-white dark:focus-within:bg-slate-700'
                }`}>
                {icon && <div className={`${isRTL ? 'pr-4 pl-2' : 'pl-4 pr-2'} transition-colors ${error ? 'text-red-400' : 'text-gray-400 group-focus-within:text-primary'}`}>{icon}</div>}
                <input
                    className={`w-full bg-transparent p-4 outline-none text-gray-900 dark:text-white font-bold placeholder:text-gray-400 placeholder:font-normal text-sm ${isRTL ? 'text-right' : 'text-left'} ${className || ''}`}
                    dir={isRTL ? 'rtl' : 'ltr'}
                    {...props}
                />
            </div>
            {error && <p className="text-[10px] font-bold text-red-500 mr-1 flex items-center gap-1 animate-slide-down"><AlertCircle size={10} /> {error}</p>}
        </div>
    );
};
