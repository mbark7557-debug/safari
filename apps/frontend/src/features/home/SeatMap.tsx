import React, { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { Trip } from '../../types';
import { bookingApi } from '../../services/api';
import { Button } from '../../components/Common';
import { IsometricSeatMap } from '../../components/IsometricSeatMap';
import { InsufficientBalanceModal } from './InsufficientBalanceModal';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

export const SeatMap: React.FC<{
    trip: Trip,
    onConfirm: (seats: number[]) => void,
    onBack: () => void,
    userBalance: number,
    onNavigateToWallet: () => void
}> = ({ trip, onConfirm, onBack, userBalance, onNavigateToWallet }) => {
    const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
    const [bookedSeats, setBookedSeats] = useState<number[]>([]);
    const [loading, setLoading] = useState(true);
    const [showBalanceModal, setShowBalanceModal] = useState(false);
    const { t } = useLanguage();
    const { isDark } = useTheme();

    const totalSeats = trip.bus?.capacity || 45;
    const isVip = trip.bus?.layout === 'vip';
    const totalPrice = selectedSeats.length * trip.price;

    useEffect(() => {
        const fetchSeats = async () => {
            try {
                const seats = await bookingApi.takenSeats(trip.trip_id);
                setBookedSeats(seats);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchSeats();
    }, [trip]);

    const toggleSeat = (seatNum: number) => {
        if (bookedSeats.includes(seatNum)) return;
        if (selectedSeats.includes(seatNum)) {
            setSelectedSeats(prev => prev.filter(s => s !== seatNum));
        } else {
            setSelectedSeats(prev => [...prev, seatNum]);
        }
    };

    const handlePaymentClick = () => {
        if (userBalance < totalPrice) {
            setShowBalanceModal(true);
        } else {
            onConfirm(selectedSeats);
        }
    };

    return (
        <div className={`h-full flex flex-col animate-slide-up min-h-screen overflow-hidden ${isDark ? 'bg-slate-900' : 'bg-gray-50'}`}>
            {/* Compact Header */}
            <div className={`backdrop-blur-md py-3 px-5 shadow-sm z-20 flex justify-between items-center shrink-0 absolute top-0 left-0 right-0 ${isDark ? 'bg-slate-800/80' : 'bg-white/80'}`}>
                <button onClick={onBack} className="text-xs font-bold text-gray-500 hover:text-primary flex items-center gap-1 transition-colors">
                    <ArrowRight size={16} className="rtl:rotate-180" />
                    {t('seatMap.back')}
                </button>
                <h2 className={`text-lg font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('seatMap.chooseYourSeat')} <span className="text-primary">{t('seatMap.chooseYourSeatHighlight')}</span></h2>
            </div>

            {/* Main Content: Map + Vertical Legend */}
            <div className={`flex-1 relative overflow-y-auto overflow-x-hidden scroll-smooth pt-16 pb-32 ${isDark ? 'bg-gradient-to-b from-slate-900 to-slate-800' : 'bg-gradient-to-b from-gray-50 to-white'}`}>

                {/* Vertical Legend (Right Side) - Fixed Position relative to container */}
                <div className={`fixed right-4 top-1/2 -translate-y-1/2 flex flex-col gap-6 backdrop-blur-md p-3 rounded-2xl border shadow-lg z-10 pointer-events-none ${isDark ? 'bg-slate-800/60 border-slate-700 shadow-slate-900/20' : 'bg-white/60 border-white/60 shadow-purple-100/20'}`}>
                    <div className="flex flex-col items-center gap-1.5">
                        <div className={`w-4 h-4 rounded-full border-2 shadow-sm ${isDark ? 'bg-slate-700 border-slate-500' : 'bg-white border-gray-300'}`}></div>
                        <span className="text-[10px] font-bold text-gray-400">{t('seatMap.available')}</span>
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-primary shadow-lg shadow-purple-500/30 ring-2 ring-primary/20"></div>
                        <span className="text-[10px] font-bold text-primary">{t('seatMap.selected')}</span>
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                        <div className={`w-4 h-4 rounded-full border ${isDark ? 'bg-slate-600 border-slate-500' : 'bg-gray-200 border-gray-300'}`}></div>
                        <span className="text-[10px] font-bold text-gray-400">{t('seatMap.booked')}</span>
                    </div>
                </div>

                {/* Seat Map (Centered & Scaled) */}
                <div className="min-h-full w-full flex items-center justify-center py-12 pr-12">
                    {loading ? (
                        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                        <div className="transform scale-100 origin-center transition-transform duration-500">
                            <IsometricSeatMap
                                totalSeats={totalSeats}
                                bookedSeats={bookedSeats}
                                selectedSeats={selectedSeats}
                                onToggle={toggleSeat}
                                layout={trip.bus?.layout}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Compact Glass Footer */}
            <div className="fixed bottom-4 left-4 right-4 z-30">
                <div className={`glass-dock p-4 rounded-[24px] border shadow-2xl backdrop-blur-xl ${isDark ? 'bg-slate-800/90 border-slate-700 shadow-slate-900/10' : 'bg-white/90 border-white/60 shadow-purple-900/10'}`}>
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex flex-col">
                            <span className="text-[10px] text-gray-400 font-bold">{t('seatMap.seats')} ({selectedSeats.length})</span>
                            <span className={`text-sm font-black truncate max-w-[120px] ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {selectedSeats.length > 0 ? selectedSeats.join(', ') : '--'}
                            </span>
                        </div>
                        <div className={`h-8 w-px mx-2 ${isDark ? 'bg-slate-700' : 'bg-gray-200'}`}></div>
                        <div className="flex flex-col text-left">
                            <span className="text-[10px] text-gray-400 font-bold">{t('seatMap.total')}</span>
                            <span className="text-xl font-black text-primary">
                                {totalPrice.toLocaleString()} <span className="text-[10px] text-gray-400">{t('currency.sdgShort')}</span>
                            </span>
                        </div>
                    </div>
                    <Button
                        onClick={handlePaymentClick}
                        disabled={selectedSeats.length === 0}
                        className="w-full py-3.5 text-sm font-black shadow-lg shadow-purple-500/20 rounded-xl active:scale-[0.98] transition-all"
                    >
                        {t('seatMap.continueToPayment')}
                    </Button>
                </div>
            </div>

            <InsufficientBalanceModal
                isOpen={showBalanceModal}
                onClose={() => setShowBalanceModal(false)}
                required={totalPrice}
                balance={userBalance}
                onGoToWallet={onNavigateToWallet}
            />
        </div>
    );
};
