import React from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';

// --- PAGE TRANSITION ---
const pageVariants: Variants = {
    initial: {
        opacity: 0,
        y: 10
    },
    animate: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.3,
            ease: "easeOut",
            staggerChildren: 0.1
        }
    },
    exit: {
        opacity: 0,
        y: -10,
        transition: {
            duration: 0.2,
            ease: "easeIn"
        }
    }
};

export const PageTransition: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <motion.div
        initial="initial"
        animate="animate"
        exit="exit"
        variants={pageVariants}
        className={className}
    >
        {children}
    </motion.div>
);

// --- STAGGER CONTAINER ---
const staggerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.08
        }
    }
};

export const StaggerContainer: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <motion.div
        variants={staggerVariants}
        initial="hidden"
        animate="show"
        className={className}
    >
        {children}
    </motion.div>
);

// --- FADE IN ITEM ---
const itemVariants: Variants = {
    hidden: { opacity: 0, y: 15, scale: 0.98 },
    show: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
            type: "spring",
            stiffness: 300,
            damping: 24
        }
    }
};

export const FadeInItem: React.FC<{ children: React.ReactNode, className?: string, onClick?: () => void }> = ({ children, className, onClick }) => (
    <motion.div
        variants={itemVariants}
        className={className}
        onClick={onClick}
    >
        {children}
    </motion.div>
);

// --- MOTION CARD ---
export const MotionCard: React.FC<{ children: React.ReactNode, className?: string, onClick?: () => void }> = ({ children, className, onClick }) => (
    <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.02, y: -2 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
        className={className}
        onClick={onClick}
    >
        {children}
    </motion.div>
);
