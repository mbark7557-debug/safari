import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

// ===========================================================================
// 🌙 نظام الثيمات (Theme System)
// ===========================================================================
// يدير الوضع الليلي والنهاري مع دعم:
// - حفظ التفضيل في localStorage
// - اتباع تفضيل النظام تلقائياً
// - تبديل سلس بين الثيمات

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextType {
    theme: Theme;
    resolvedTheme: ResolvedTheme;
    setTheme: (theme: Theme) => void;
    toggleTheme: () => void;
    isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// 🔑 مفتاح التخزين المحلي
const THEME_KEY = 'safarak_theme';

// 🎯 دالة لتحديد الثيم الفعلي من تفضيل النظام
const getSystemTheme = (): ResolvedTheme => {
    if (typeof window !== 'undefined') {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
};

// 🏠 مزود الثيم
export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // 📝 حالة الثيم (الافتراضي: الوضع النهاري)
    const [theme, setThemeState] = useState<Theme>(() => {
        if (typeof window === 'undefined') return 'light';
        const saved = localStorage.getItem(THEME_KEY);
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
            return saved;
        }
        return 'light'; // الافتراضي هو الوضع النهاري
    });

    // 🎯 الثيم الفعلي المطبق
    const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => {
        if (typeof window === 'undefined') return 'light';
        const saved = localStorage.getItem(THEME_KEY) as Theme;
        if (saved === 'system' || !saved) {
            return getSystemTheme();
        }
        return saved === 'dark' ? 'dark' : 'light';
    });

    // 🔄 تغيير الثيم
    const setTheme = useCallback((newTheme: Theme) => {
        setThemeState(newTheme);
        localStorage.setItem(THEME_KEY, newTheme);
    }, []);

    // 🔄 تبديل الثيم بين فاتح ومظلم
    const toggleTheme = useCallback(() => {
        const newTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
    }, [resolvedTheme, setTheme]);

    // 🎬 تطبيق الثيم على الـ DOM
    useEffect(() => {
        const resolved = theme === 'system' ? getSystemTheme() : theme;
        setResolvedTheme(resolved);

        // تطبيق الـ class على document
        const root = document.documentElement;
        if (resolved === 'dark') {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }

        // تحديث لون الـ meta theme-color للمتصفح
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) {
            metaTheme.setAttribute('content', resolved === 'dark' ? '#1a1a2e' : '#ffffff');
        }
    }, [theme]);

    // 👂 الاستماع لتغيير تفضيل النظام
    useEffect(() => {
        if (theme !== 'system') return;

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = () => {
            setResolvedTheme(getSystemTheme());
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, [theme]);

    const isDark = resolvedTheme === 'dark';

    return (
        <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme, isDark }}>
            {children}
        </ThemeContext.Provider>
    );
};

// 🎣 Hook لاستخدام الثيم
export const useTheme = (): ThemeContextType => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
