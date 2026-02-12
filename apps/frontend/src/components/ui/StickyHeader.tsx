import React, { useState, useEffect } from 'react';

export interface StickyHeaderProps {
    children: React.ReactNode;
    className?: string;
    threshold?: number;
}

export const StickyHeader: React.FC<StickyHeaderProps> = ({ children, className, threshold = 10 }) => {
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > threshold);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [threshold]);

    return (
        <div className={`sticky top-0 z-[var(--z-sticky)] transition-all duration-300 ${isScrolled ? 'bg-white/95 dark:bg-slate-900/95 shadow-sm border-b border-gray-100 dark:border-gray-800 pt-[env(safe-area-inset-top,20px)]' : 'bg-transparent pt-[env(safe-area-inset-top,20px)]'} ${className || ''}`}>
            <div className={`transition-all duration-300 ${isScrolled ? 'py-3 px-4' : 'py-4 px-4'}`}>
                {children}
            </div>
        </div>
    );
};
