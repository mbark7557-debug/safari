import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { Moon, Sun, Monitor } from 'lucide-react';
import { useLanguage } from '../i18n';

// ===========================================================================
// 🌙 مكون تبديل الثيم (Theme Switcher)
// ===========================================================================
// زر لتبديل الوضع بين النهاري والليلي

interface ThemeSwitcherProps {
    variant?: 'toggle' | 'buttons' | 'icon';
    className?: string;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
    variant = 'toggle',
    className = ''
}) => {
    const { theme, setTheme, resolvedTheme, toggleTheme, isDark } = useTheme();
    const { t } = useLanguage();

    if (variant === 'icon') {
        return (
            <button
                onClick={toggleTheme}
                className={`p-2 rounded-xl transition-all duration-300 ${isDark
                        ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    } ${className}`}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
        );
    }

    if (variant === 'buttons') {
        return (
            <div className={`flex flex-col gap-2 ${className}`}>
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {t('settings.darkMode')}
                </label>
                <div className="flex gap-2">
                    <button
                        onClick={() => setTheme('light')}
                        className={`flex-1 py-2 px-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${theme === 'light'
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                            }`}
                    >
                        <Sun size={16} />
                        <span className="text-sm">نهاري</span>
                    </button>
                    <button
                        onClick={() => setTheme('dark')}
                        className={`flex-1 py-2 px-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${theme === 'dark'
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                            }`}
                    >
                        <Moon size={16} />
                        <span className="text-sm">ليلي</span>
                    </button>
                    <button
                        onClick={() => setTheme('system')}
                        className={`flex-1 py-2 px-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${theme === 'system'
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                            }`}
                    >
                        <Monitor size={16} />
                        <span className="text-sm">تلقائي</span>
                    </button>
                </div>
            </div>
        );
    }

    // Default: toggle
    return (
        <div className={`flex items-center justify-between ${className}`}>
            <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl transition-colors ${isDark ? 'bg-purple-900/50' : 'bg-purple-100'
                    }`}>
                    {isDark ? (
                        <Moon className="text-purple-400" size={20} />
                    ) : (
                        <Sun className="text-purple-600" size={20} />
                    )}
                </div>
                <div>
                    <p className="font-medium text-gray-800 dark:text-gray-100">
                        {t('settings.darkMode')}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {isDark ? 'مفعّل' : 'غير مفعّل'}
                    </p>
                </div>
            </div>

            {/* Toggle Switch */}
            <button
                onClick={toggleTheme}
                className={`relative w-14 h-7 rounded-full transition-all duration-300 ${isDark
                        ? 'bg-purple-600'
                        : 'bg-gray-300'
                    }`}
            >
                <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transform transition-transform duration-300 flex items-center justify-center ${isDark ? 'translate-x-8' : 'translate-x-1'
                    }`}>
                    {isDark ? (
                        <Moon size={12} className="text-purple-600" />
                    ) : (
                        <Sun size={12} className="text-yellow-500" />
                    )}
                </div>
            </button>
        </div>
    );
};

export default ThemeSwitcher;
