import React from 'react';

interface AiAssistantIconProps {
    size?: number;
    className?: string;
}

/**
 * Custom AI Assistant Icon for Safarak
 * Combines headset (customer support) with sparkle (AI) elements
 * Uses currentColor for theme compatibility (light/dark mode)
 */
export const AiAssistantIcon: React.FC<AiAssistantIconProps> = ({
    size = 24,
    className = ''
}) => {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            className={className}
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Headset arc */}
            <path
                d="M4 17V12C4 7.58172 7.58172 4 12 4C16.4183 4 20 7.58172 20 12V17"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />

            {/* Left ear cup */}
            <rect
                x="2"
                y="14"
                width="4"
                height="6"
                rx="1"
                fill="currentColor"
            />

            {/* Right ear cup */}
            <rect
                x="18"
                y="14"
                width="4"
                height="6"
                rx="1"
                fill="currentColor"
            />

            {/* AI Sparkle - top right */}
            <circle cx="18" cy="6" r="1.5" fill="currentColor" />
            <path
                d="M18 3V4M18 8V9M15 6H16M20 6H21"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
        </svg>
    );
};

/**
 * Animated version with pulse effect for FAB button
 */
export const AiAssistantIconAnimated: React.FC<AiAssistantIconProps> = ({
    size = 28,
    className = ''
}) => {
    return (
        <div className="relative inline-flex items-center justify-center">
            <AiAssistantIcon size={size} className={className} />
            {/* Sparkle animation overlay */}
            <span
                className="absolute top-0 right-0 w-2 h-2 bg-yellow-400 rounded-full animate-ping"
                style={{ animationDuration: '1.5s' }}
            />
            <span
                className="absolute top-0 right-0 w-2 h-2 bg-yellow-300 rounded-full"
            />
        </div>
    );
};

export default AiAssistantIcon;
