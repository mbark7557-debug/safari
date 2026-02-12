import React from 'react';

interface PageContainerProps {
    children: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
    noPadding?: boolean;
    withStickyHeader?: boolean;
    withBottomNav?: boolean;
}

/**
 * PageContainer
 * 
 * The standardized wrapper for all application screens.
 * Automatically handles:
 * - 100dvh (Dynamic Viewport Height)
 * - Safe Area Insets (Top, Bottom, Left, Right)
 * - Background Color
 * - Overflow Management
 * - Intelligent padding for Sticky Headers and Bottom Nav
 */
export const PageContainer: React.FC<PageContainerProps> = ({
    children,
    className,
    style,
    noPadding = false,
    withStickyHeader = false,
    withBottomNav = false
}) => {
    return (
        <div
            className={`
                min-h-[100dvh] 
                w-full 
                bg-gray-50 dark:bg-slate-950 
                ${withStickyHeader ? 'pt-0' : 'pt-[env(safe-area-inset-top)]'}
                ${withBottomNav ? 'pb-[calc(env(safe-area-inset-bottom)+80px)]' : 'pb-[env(safe-area-inset-bottom)]'}
                pl-[env(safe-area-inset-left)] 
                pr-[env(safe-area-inset-right)] 
                flex flex-col
                ${noPadding ? '' : 'px-4'}
                ${className || ''}
            `}
            style={style}
        >
            {children}
        </div>
    );
};
