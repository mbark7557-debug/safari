import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface SeatProps {
    seatNumber: number;
    status: 'available' | 'selected' | 'booked' | 'locked';
    onClick: (seatNumber: number) => void;
}

const SeatComponent: React.FC<SeatProps> = ({ seatNumber, status, onClick }) => {
    const isReserved = status === 'booked' || status === 'locked';
    const isSelected = status === 'selected';

    return (
        <motion.button
            whileTap={!isReserved ? { scale: 0.9 } : {}}
            onClick={() => !isReserved && onClick(seatNumber)}
            disabled={isReserved}
            className={`
        relative w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-all duration-200
        ${isReserved
                    ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                    : isSelected
                        ? 'bg-primary text-white shadow-lg shadow-primary/30 scale-110 ring-2 ring-primary ring-offset-2'
                        : 'bg-white border-2 border-gray-200 text-gray-500 hover:border-primary hover:text-primary'
                }
      `}
        >
            {isSelected ? <Check size={16} strokeWidth={3} /> : seatNumber}
        </motion.button>
    );
};

export const Seat = React.memo(SeatComponent, (prev, next) => {
    return prev.status === next.status && prev.seatNumber === next.seatNumber;
});
