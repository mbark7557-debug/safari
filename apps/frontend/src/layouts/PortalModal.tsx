import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface PortalModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: React.ReactNode;
    zIndex?: number | string;
    className?: string;
}

/**
 * PortalModal
 * 
 * Renders a modal at the document.body level using React Portals.
 * This ensures the modal is ALWAYS on top of other content, regardless of 
 * the parent component's z-index or overflow settings.
 */
export const PortalModal: React.FC<PortalModalProps> = ({ isOpen, onClose, title, children, zIndex = 'var(--z-modal)', className }) => {
    const { isDark } = useTheme();

    useEffect(() => {
        if (isOpen) {
            // Prevent body scrolling and overscroll bounce when modal is open
            document.body.style.overflow = 'hidden';
            document.body.style.overscrollBehavior = 'none';
        } else {
            document.body.style.overflow = 'unset';
            document.body.style.overscrollBehavior = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
            document.body.style.overscrollBehavior = 'unset';
        };
    }, [isOpen]);

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                        style={{ zIndex: zIndex }}
                        onClick={onClose}
                    />

                    {/* Modal Container */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
                        style={{ zIndex: zIndex }}
                    >
                        {/* Modal Content */}
                        <div
                            className={`w-full max-w-md max-h-[90dvh] rounded-[32px] shadow-2xl overflow-hidden flex flex-col pointer-events-auto ${isDark ? 'bg-slate-800 shadow-slate-900/50' : 'bg-white'} ${className || ''}`}
                            onClick={e => e.stopPropagation()}
                        >
                            {title && (
                                <div className={`p-6 border-b flex items-center justify-between backdrop-blur-md z-10 sticky top-0 ${isDark ? 'border-slate-700 bg-slate-800/90' : 'border-gray-100 bg-white/80'}`}>
                                    <h3 className={`text-xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{title}</h3>
                                    <button onClick={onClose} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-700 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
                                        <X size={20} />
                                    </button>
                                </div>
                            )}
                            <div className="p-6 overflow-y-auto custom-scrollbar overscroll-contain">
                                {children}
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>,
        document.body
    );
};
