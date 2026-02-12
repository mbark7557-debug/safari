
import React, { createContext, useContext, useState, useEffect } from 'react';
import arTranslations from './ar.json';
import enTranslations from './en.json';

export type Language = 'ar' | 'en';
type Translations = Record<string, any>;

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
    dir: 'rtl' | 'ltr';
    toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Pre-loaded translations for instant access
const allTranslations: Record<Language, Translations> = {
    ar: arTranslations,
    en: enTranslations
};

// Helper to get nested value from object by string path (e.g. "home.title")
const getNestedValue = (obj: any, path: string): string => {
    const result = path.split('.').reduce((prev, curr) => {
        return prev ? prev[curr] : null;
    }, obj);
    return result || path;
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // 💡 نسترجع اللغة المفضلة من الذاكرة، أو نستخدم العربية كافتراضي
    const [language, setLanguage] = useState<Language>(() => {
        const saved = localStorage.getItem('safarak_language');
        return (saved === 'en' || saved === 'ar') ? saved : 'ar';
    });

    useEffect(() => {
        // 🔄 عند تغيير اللغة:
        // 1. نحفظها في الذاكرة
        localStorage.setItem('safarak_language', language);

        // 2. نغير اتجاه الصفحة (RTL للعربي، LTR للإنجليزي)
        const dir = language === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.dir = dir;
        document.documentElement.lang = language;
    }, [language]);

    const t = (key: string): string => {
        // دالة الترجمة - تستخدم الترجمات المحملة مسبقاً
        return getNestedValue(allTranslations[language], key);
    };

    const toggleLanguage = () => {
        setLanguage(prev => prev === 'ar' ? 'en' : 'ar');
    };

    return (
        <LanguageContext.Provider value={{
            language,
            setLanguage,
            t,
            dir: language === 'ar' ? 'rtl' : 'ltr',
            toggleLanguage
        }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};

