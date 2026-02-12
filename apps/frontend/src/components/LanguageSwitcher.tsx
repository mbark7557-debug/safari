import React from 'react';
import { useLanguage, Language } from '../i18n';
import { Globe } from 'lucide-react';

// ===========================================================================
// 🌍 مكون تبديل اللغة (Language Switcher)
// ===========================================================================
// زر بسيط لتبديل اللغة بين العربية والإنجليزية

interface LanguageSwitcherProps {
    variant?: 'button' | 'toggle' | 'dropdown';
    className?: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
    variant = 'toggle',
    className = ''
}) => {
    const { language, setLanguage, t } = useLanguage();

    const toggleLanguage = () => {
        setLanguage(language === 'ar' ? 'en' : 'ar');
    };

    if (variant === 'button') {
        return (
            <button
                onClick={toggleLanguage}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-100 text-purple-700 hover:bg-purple-200 transition-colors ${className}`}
            >
                <Globe size={18} />
                <span className="font-medium">
                    {language === 'ar' ? 'English' : 'العربية'}
                </span>
            </button>
        );
    }

    if (variant === 'dropdown') {
        return (
            <div className={`flex flex-col gap-2 ${className}`}>
                <label className="text-sm font-medium text-gray-600">
                    {t('settings.language')}
                </label>
                <div className="flex gap-2">
                    <button
                        onClick={() => setLanguage('ar')}
                        className={`flex-1 py-2 px-4 rounded-xl font-medium transition-all ${language === 'ar'
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                    >
                        {t('settings.arabic')}
                    </button>
                    <button
                        onClick={() => setLanguage('en')}
                        className={`flex-1 py-2 px-4 rounded-xl font-medium transition-all ${language === 'en'
                                ? 'bg-purple-600 text-white shadow-lg'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                    >
                        {t('settings.english')}
                    </button>
                </div>
            </div>
        );
    }

    // Default: toggle
    return (
        <div className={`flex items-center justify-between ${className}`}>
            <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-xl">
                    <Globe className="text-purple-600" size={20} />
                </div>
                <div>
                    <p className="font-medium text-gray-800">{t('settings.language')}</p>
                    <p className="text-sm text-gray-500">
                        {language === 'ar' ? t('settings.arabic') : t('settings.english')}
                    </p>
                </div>
            </div>
            <button
                onClick={toggleLanguage}
                className="px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl font-medium shadow-md hover:shadow-lg transition-all"
            >
                {language === 'ar' ? 'EN' : 'ع'}
            </button>
        </div>
    );
};

export default LanguageSwitcher;
