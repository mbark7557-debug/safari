import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { Seat } from '../features/home/components/Seat';

interface IsometricSeatMapProps {
    totalSeats: number;
    bookedSeats: number[];
    selectedSeats: number[];
    onToggle: (seat: number) => void;
    layout?: 'standard' | 'vip';
}

export const IsometricSeatMap: React.FC<IsometricSeatMapProps> = ({
    totalSeats,
    bookedSeats,
    selectedSeats,
    onToggle,
    layout = 'standard'
}) => {
    const isVip = layout === 'vip';

    // Generate the Grid Layout
    const seatGrid = useMemo(() => {
        const grid = [];
        let currentSeat = 1;
        let row = 1;

        while (currentSeat <= totalSeats) {
            const remainingSeats = totalSeats - currentSeat + 1;
            const isLastRow = remainingSeats <= 5;
            const isDoorRow = !isVip && !isLastRow && (row === 6 || row === 7);

            if (isVip) {
                grid.push({ type: 'seat', num: currentSeat++, row, col: 1 });
                grid.push({ type: 'aisle', row, col: 2 });
                grid.push({ type: 'seat', num: currentSeat++, row, col: 3 });
                grid.push({ type: 'seat', num: currentSeat++, row, col: 4 });
            } else {
                // Standard Layout
                if (isLastRow) {
                    // Back row (5 seats)
                    grid.push({ type: 'seat', num: currentSeat++, row, col: 1 });
                    if (currentSeat <= totalSeats) grid.push({ type: 'seat', num: currentSeat++, row, col: 2 });
                    if (currentSeat <= totalSeats) grid.push({ type: 'seat', num: currentSeat++, row, col: 3 }); // Middle seat
                    if (currentSeat <= totalSeats) grid.push({ type: 'seat', num: currentSeat++, row, col: 4 });
                    if (currentSeat <= totalSeats) grid.push({ type: 'seat', num: currentSeat++, row, col: 5 });
                } else if (isDoorRow) {
                    grid.push({ type: 'gap', row, col: 1 });
                    grid.push({ type: 'gap', row, col: 2 });
                    grid.push({ type: 'aisle', row, col: 3 });
                    if (currentSeat <= totalSeats) grid.push({ type: 'seat', num: currentSeat++, row, col: 4 });
                    if (currentSeat <= totalSeats) grid.push({ type: 'seat', num: currentSeat++, row, col: 5 });
                } else {
                    // Normal row (2-2)
                    grid.push({ type: 'seat', num: currentSeat++, row, col: 1 });
                    if (currentSeat <= totalSeats) grid.push({ type: 'seat', num: currentSeat++, row, col: 2 });
                    grid.push({ type: 'aisle', row, col: 3 });
                    if (currentSeat <= totalSeats) grid.push({ type: 'seat', num: currentSeat++, row, col: 4 });
                    if (currentSeat <= totalSeats) grid.push({ type: 'seat', num: currentSeat++, row, col: 5 });
                }
            }
            row++;
        }
        return grid;
    }, [totalSeats, isVip]);

    return (
        <div className="w-full py-2 px-2 bg-white rounded-3xl shadow-sm border border-gray-100">
            {/* Driver Icon */}
            <div className="flex justify-start mb-8 px-4">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center border border-gray-200">
                    <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 text-gray-400" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <circle cx="12" cy="12" r="2" />
                        <path d="M12 14v8" />
                        <path d="M2.05 10L12 12l9.95-2" />
                    </svg>
                </div>
            </div>

            {/* Seats Grid */}
            <div className="flex justify-center">
                <div className={`grid ${isVip ? 'grid-cols-4' : 'grid-cols-5'} gap-y-4 gap-x-3`}>
                    {seatGrid.map((cell, i) => {
                        if (cell.type === 'aisle') return <div key={`aisle-${i}`} className="w-8 flex justify-center"><div className="h-full w-px bg-gray-200 dashed-line"></div></div>;
                        if (cell.type === 'gap') return <div key={`gap-${i}`} className="w-10 h-10"></div>;

                        const seatNum = cell.num!;
                        const isReserved = bookedSeats.includes(seatNum);
                        const isSelected = selectedSeats.includes(seatNum);

                        return (
                            <Seat
                                key={seatNum}
                                seatNumber={seatNum}
                                status={isReserved ? 'booked' : isSelected ? 'selected' : 'available'}
                                onClick={onToggle}
                            />
                        );
                    })}
                </div>
            </div>

            {/* Legend */}
            <div className="flex justify-center gap-6 mt-8 pt-6 border-t border-gray-100">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-white border-2 border-gray-200"></div>
                    <span className="text-xs text-gray-500 font-medium">متاح</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-primary"></div>
                    <span className="text-xs text-gray-500 font-medium">محدد</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-gray-100"></div>
                    <span className="text-xs text-gray-500 font-medium">محجوز</span>
                </div>
            </div>
        </div>
    );
};
