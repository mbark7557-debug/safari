import React from 'react';
import { X } from 'lucide-react';

interface SeatGridProps {
    totalSeats: number;
    bookedSeats: number[];
    selectedSeats: number[];
    onToggle: (seat: number) => void;
    layout?: 'standard' | 'vip';
}

const SeatGridComponent: React.FC<SeatGridProps> = ({ totalSeats, bookedSeats, selectedSeats, onToggle, layout = 'standard' }) => {
    const isVip = layout === 'vip';

    return (
        <div className="glass-card p-4 sm:p-6 rounded-2xl sm:rounded-[40px] mx-auto relative overflow-visible border border-white/40 shadow-xl shadow-purple-100/20">
            <div className="flex justify-end mb-8 px-4 opacity-50">
                <div className="w-10 h-10 border-2 border-gray-200 rounded-full flex items-center justify-center bg-gray-50">
                    <img src="https://cdn-icons-png.flaticon.com/512/5057/5057312.png" className="w-5 opacity-40 grayscale" alt="Driver" />
                </div>
            </div>
            <div className={`grid gap-3 ${isVip ? 'grid-cols-3' : 'grid-cols-4'}`}>
                {Array.from({ length: totalSeats }).map((_, i) => {
                    const seatNum = i + 1;
                    const isReserved = bookedSeats.includes(seatNum);
                    const isSelected = selectedSeats.includes(seatNum);
                    const isAisle = isVip ? (i % 3 === 0) : (i % 4 === 1);

                    return (
                        <React.Fragment key={seatNum}>
                            <button
                                onClick={() => onToggle(seatNum)}
                                disabled={isReserved}
                                className={`
                                    h-10 rounded-xl text-xs font-black flex items-center justify-center transition-all duration-300 relative
                                    ${isReserved ? 'bg-gray-100 text-gray-300 cursor-not-allowed' :
                                        isSelected ? 'bg-primary text-white shadow-lg shadow-purple-300 scale-110 z-10 ring-2 ring-white' :
                                            'bg-white border border-gray-200 text-gray-700 hover:border-primary hover:text-primary hover:shadow-md'}
                                `}
                            >
                                {seatNum}
                                {isReserved && <div className="absolute inset-0 flex items-center justify-center"><X size={14} className="text-gray-400" /></div>}
                                {isSelected && <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>}
                            </button>
                            {isAisle && <div className="w-4"></div>}
                        </React.Fragment>
                    );
                })}
            </div>
        </div>
    );
};

export const SeatGrid = React.memo(SeatGridComponent);
