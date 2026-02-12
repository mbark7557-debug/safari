import React from 'react';

interface BadgeProps {
    children: React.ReactNode;
    variant?: 'primary' | 'success' | 'warning' | 'danger';
}

export const Badge = ({ children, variant = 'primary' }: BadgeProps) => {
    const variants = {
        primary: "bg-purple-50 text-primary border-purple-100",
        success: "bg-emerald-50 text-emerald-600 border-emerald-100",
        warning: "bg-amber-50 text-amber-600 border-amber-100",
        danger: "bg-red-50 text-red-600 border-red-100"
    };
    return (
        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black border ${variants[variant]}`}>
            {children as React.ReactNode}
        </span>
    );
};
