import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bus, Calendar, Clock, MapPin, Ticket, AlertCircle, ArrowRight, Search, Filter, QrCode, Download, Share2, LogOut, Upload, Copy } from 'lucide-react';
import { Reservation, Trip } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { Modal, TicketCard, Button, StickyHeader } from '../components/Common';
import { bookingApi, paymentApi } from '../services/api';
import { StorageService } from '../services/storage';
import { useToast } from '../contexts/ToastContext';
import { PageContainer } from '../layouts/PageContainer';
import { useLanguage } from '../i18n';
import { useTheme } from '../contexts/ThemeContext';



export const MyTripsView: React.FC = () => {
    const { user, logout } = useAuth();
    const currentUser = user!;
    const { showToast } = useToast();
    const { t } = useLanguage();
    const { isDark } = useTheme();
    const [searchParams, setSearchParams] = useSearchParams();

    const filter = (searchParams.get('filter') as 'upcoming' | 'completed' | 'cancelled') || 'upcoming';
    const ticketId = searchParams.get('ticketId');

    const [trips, setTrips] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState<string | null>(null);
    const [uploading, setUploading] = useState<string | null>(null);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !uploading) return;
        
        try {
            await paymentApi.uploadReceipt(uploading, file);
            showToast("تم رفع الإيصال بنجاح. الحجز قيد المراجعة.", "success");
            loadBookings();
        } catch (error: any) {
            showToast(error.message, "error");
        } finally {
            setUploading(null);
            if(fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    // Derived state for modal
    const selectedTicket = trips.find(t => t.reservation_id === ticketId) || null;

    const setFilter = (newFilter: string) => {
        setSearchParams(prev => {
            prev.set('filter', newFilter);
            return prev;
        });
    };

    const setSelectedTicket = (ticket: Reservation | null) => {
        setSearchParams(prev => {
            if (ticket) {
                prev.set('ticketId', ticket.reservation_id);
            } else {
                prev.delete('ticketId');
            }
            return prev;
        });
    };

    const loadBookings = async () => {
        setLoading(true);
        try {
            const data = await bookingApi.listMine();
            const mapped = data.map((booking: any) => ({
                reservation_id: booking.id,
                user_id: booking.userId,
                passenger_name: booking.passengerName,
                trip_id: booking.tripId,
                reservation_date: booking.reservationDate,
                total_amount: booking.totalAmount,
                status: booking.status,
                seats: booking.seats?.map((s: any) => s.seatNumber) || [],
                payment_method: booking.paymentMethod?.toLowerCase?.() || 'wallet',
                tripDetails: booking.trip
                    ? ({
                        trip_id: booking.trip.id,
                        bus_id: booking.trip.busId,
                        origin: booking.trip.origin,
                        destination: booking.trip.destination,
                        departure_time: booking.trip.departureTime,
                        arrival_time: booking.trip.arrivalTime,
                        price: booking.trip.price,
                        bus: booking.trip.bus,
                        agency: booking.trip.bus?.agency,
                    } as Trip)
                    : undefined,
            })) as Reservation[];
            setTrips(mapped);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadBookings();
    }, [currentUser]);

    const filteredTrips = trips.filter(t => {
        const tripDate = new Date(t.tripDetails?.departure_time || '');
        const now = new Date();

        if (t.status === 'cancelled') return filter === 'cancelled';
        if (filter === 'completed') return tripDate < now;
        if (filter === 'upcoming') return tripDate >= now;
        return true;
    });

    const handleCancelBooking = async (id: string) => {
        if (!window.confirm(t('myTrips.confirmCancel'))) return;
        setProcessing(id);
        try {
            await StorageService.cancelBooking(id);
            showToast(t('myTrips.cancelSuccess'), "success");
            loadBookings();
        } catch (e: any) {
            showToast(e.message || t('myTrips.cancelFailed'), "error");
        } finally {
            setProcessing(null);
        }
    };

    return (
        <PageContainer withStickyHeader withBottomNav className="px-6">
            <StickyHeader className={`mb-6 ${isDark ? '!bg-slate-900' : '!bg-gray-50'}`}>
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className={`text-4xl font-black tracking-tight mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('myTrips.title')}</h1>
                        <p className={`font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('myTrips.subtitle')}</p>
                    </div>
                    <div className="flex gap-3">
                        <button onClick={logout} className={`w-14 h-14 rounded-[20px] flex items-center justify-center transition-colors ${isDark ? 'bg-slate-800 text-gray-400 hover:text-red-400 border-slate-700' : 'bg-white text-gray-500 hover:text-red-500 shadow-lg shadow-purple-100 border border-purple-50'}`} title={t('auth.logout')}>
                            <LogOut size={24} className="rtl:rotate-180" />
                        </button>
                        <div className={`w-14 h-14 rounded-[20px] flex items-center justify-center text-primary ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-gradient-to-br from-purple-50 to-white shadow-lg shadow-purple-100 border border-purple-50'}`}>
                            <Ticket size={28} />
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className={`flex p-1.5 backdrop-blur-xl border rounded-2xl relative shadow-sm max-w-md mx-auto ${isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-white/80 border-white/50'}`}>
                    {(['upcoming', 'completed', 'cancelled'] as const).map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`flex-1 py-3 rounded-xl text-sm font-black transition-all relative z-10 duration-300 ${filter === f
                                ? (isDark ? 'bg-primary text-white shadow-lg' : 'bg-gray-900 text-white shadow-lg shadow-gray-200 scale-[1.02]')
                                : (isDark ? 'text-gray-400 hover:text-gray-200 hover:bg-slate-700' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50')
                                }`}
                        >
                            {f === 'upcoming' ? t('myTrips.upcoming') : f === 'completed' ? t('myTrips.completed') : t('myTrips.cancelled')}
                        </button>
                    ))}
                </div>
            </StickyHeader>

            <div className="space-y-8">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-24 gap-6">
                        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-gray-400 font-bold text-sm animate-pulse">{t('myTrips.loading')}</p>
                    </div>
                ) : filteredTrips.length === 0 ? (
                    <div className={`text-center py-24 glass-panel rounded-[40px] border border-dashed ${isDark ? 'border-slate-700 bg-slate-800/30' : 'border-gray-200 bg-gray-50/30'}`}>
                        <div className={`w-28 h-28 rounded-full flex items-center justify-center mx-auto mb-8 animate-float ${isDark ? 'bg-slate-800 shadow-xl shadow-slate-900' : 'bg-white shadow-xl shadow-purple-100'}`}>
                            <Ticket size={48} className="text-gray-300" />
                        </div>
                        <h3 className={`font-black text-2xl mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {filter === 'upcoming' ? t('myTrips.noTripsUpcoming') : filter === 'completed' ? t('myTrips.noTripsCompleted') : t('myTrips.noTripsCancelled')}
                        </h3>
                        <p className={`font-medium mb-10 max-w-xs mx-auto leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {filter === 'upcoming' ? t('myTrips.noTripsDesc') : t('myTrips.noTripsHistoryDesc')}
                        </p>
                        {filter === 'upcoming' && (
                            <Button onClick={() => window.location.href = '/'} className="w-auto px-12 py-4 shadow-xl shadow-purple-200 hover:shadow-purple-300 hover:-translate-y-1 text-base">
                                {t('myTrips.bookNew')}
                            </Button>
                        )}
                    </div>
                ) : (
                    filteredTrips.map((booking, idx) => {
                        const trip = booking.tripDetails!;
                        const isUpcoming = filter === 'upcoming';

                        return (
                            <div
                                key={booking.reservation_id}
                                className="group relative animate-slide-up"
                                style={{ animationDelay: `${idx * 100}ms` }}
                            >
                                {/* Boarding Pass UI */}
                                <div className={`rounded-[32px] shadow-sm border overflow-hidden transition-all duration-500 relative ${isDark ? 'bg-slate-800 border-slate-700 hover:shadow-xl hover:shadow-slate-900/50' : 'bg-white border-gray-100 hover:shadow-xl hover:shadow-purple-100/50'}`}>
                                    {/* Top Section (Main Info) */}
                                    <div className="p-6 sm:p-8 relative z-10">
                                        <div className="flex justify-between items-start mb-8">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-primary font-black text-lg ${isDark ? 'bg-primary/20' : 'bg-purple-50'}`}>
                                                    {trip.agency?.name?.charAt(0) || 'S'}
                                                </div>
                                                <div>
                                                    <h3 className={`font-black text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>{trip.agency?.name || t('app.name')}</h3>
                                                    <p className="text-xs font-bold text-gray-400 mt-0.5">{t('myTrips.bookingId')}: #{booking.reservation_id.slice(-6)}</p>
                                                </div>
                                            </div>
                                            {booking.status === 'cancelled' ? (
                                                <span className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2">
                                                    <AlertCircle size={14} /> {t('myTrips.cancelled')}
                                                </span>
                                            ) : booking.status === 'pending_payment' ? (
                                                <span className="bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2">
                                                    <AlertCircle size={14} /> بانتظار الدفع
                                                </span>
                                            ) : booking.status === 'PENDING_VERIFICATION' ? (
                                                <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2">
                                                    <Clock size={14} /> قيد المراجعة
                                                </span>
                                            ) : (
                                                <span className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 ${isUpcoming ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' : (isDark ? 'bg-slate-700 text-gray-400' : 'bg-gray-100 text-gray-500')}`}>
                                                    {isUpcoming ? t('myTrips.confirmed') : t('myTrips.completed')}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center justify-between mb-8 relative">
                                            {/* Line Connector */}
                                            <div className={`absolute top-1/2 left-0 w-full h-0.5 -z-10 ${isDark ? 'bg-slate-700' : 'bg-gray-100'}`}></div>

                                            <div className={`text-center px-2 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                                                <p className="text-gray-400 text-xs font-bold mb-1">{t('home.from')}</p>
                                                <h2 className={`text-2xl sm:text-3xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{trip.origin}</h2>
                                                <p className="text-primary font-bold text-xs mt-1 bg-purple-50 dark:bg-primary/20 px-2 py-0.5 rounded-lg inline-block">{new Date(trip.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                            </div>

                                            <div className={`p-2 rounded-full border ${isDark ? 'bg-slate-800 border-slate-700 text-gray-500' : 'bg-white border-gray-100 text-gray-300'}`}>
                                                <Bus size={20} />
                                            </div>

                                            <div className={`text-center px-2 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                                                <p className="text-gray-400 text-xs font-bold mb-1">{t('myTrips.to')}</p>
                                                <h2 className={`text-2xl sm:text-3xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{trip.destination}</h2>
                                                <p className="text-gray-400 font-bold text-xs mt-1">{new Date(trip.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-3 gap-4">
                                            <div className={`p-4 rounded-2xl ${isDark ? 'bg-slate-900/50' : 'bg-gray-50'}`}>
                                                <div className="flex items-center gap-2 text-gray-400 text-xs font-bold mb-1">
                                                    <Calendar size={14} /> {t('myTrips.dateLabel')}
                                                </div>
                                                <p className={`font-black text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{new Date(trip.departure_time).toLocaleDateString('ar-EG')}</p>
                                            </div>
                                            <div className={`p-4 rounded-2xl ${isDark ? 'bg-slate-900/50' : 'bg-gray-50'}`}>
                                                <div className="flex items-center gap-2 text-gray-400 text-xs font-bold mb-1">
                                                    <Ticket size={14} /> {t('myTrips.seatsLabel')}
                                                </div>
                                                <p className={`font-black text-sm truncate ${isDark ? 'text-white' : 'text-gray-900'}`} dir="ltr">{booking.seats.join(', ')}</p>
                                            </div>
                                            <div className={`p-4 rounded-2xl ${isDark ? 'bg-slate-900/50' : 'bg-gray-50'}`}>
                                                <div className="flex items-center gap-2 text-gray-400 text-xs font-bold mb-1">
                                                    <Bus size={14} /> {t('myTrips.busLabel')}
                                                </div>
                                                <p className={`font-black text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{trip.bus?.plate_number || '---'}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Tear-off Line */}
                                    <div className="relative flex items-center justify-between px-4">
                                        <div className={`w-6 h-6 rounded-full -ml-7 ${isDark ? 'bg-slate-900' : 'bg-gray-50'}`}></div>
                                        <div className={`flex-1 border-t-2 border-dashed mx-2 ${isDark ? 'border-slate-700' : 'border-gray-200'}`}></div>
                                        <div className={`w-6 h-6 rounded-full -mr-7 ${isDark ? 'bg-slate-900' : 'bg-gray-50'}`}></div>
                                    </div>

                                    {/* Bottom Section (Actions & QR) */}
                                    <div className={`p-6 flex justify-between items-center ${isDark ? 'bg-slate-900/30' : 'bg-gray-50/30'}`}>
                                        <div className="flex gap-3 flex-1">
                                            {isUpcoming ? (
                                                <>
                                                    {booking.status === 'pending_payment' ? (
                                                        <div className="flex flex-col w-full gap-3">
                                                            {trip.agency?.bankAccountNumber && (
                                                                <div className={`p-3 rounded-2xl border-2 border-dashed flex items-center justify-between ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-orange-50/30 border-orange-100'}`}>
                                                                    <div className="flex flex-col">
                                                                        <span className="text-[8px] text-gray-400 font-bold uppercase tracking-wider mb-0.5">رقم الحساب BOK</span>
                                                                        <span className={`text-sm font-black font-mono ${isDark ? 'text-primary' : 'text-gray-900'}`}>{trip.agency.bankAccountNumber}</span>
                                                                    </div>
                                                                    <button 
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            navigator.clipboard.writeText(trip.agency?.bankAccountNumber || '');
                                                                            showToast('تم نسخ رقم الحساب', 'success');
                                                                        }}
                                                                        className={`p-2 rounded-lg transition-all active:scale-95 ${isDark ? 'bg-slate-700 text-gray-300' : 'bg-white text-primary shadow-sm'}`}
                                                                    >
                                                                        <Copy size={14} />
                                                                    </button>
                                                                </div>
                                                            )}
                                                            <button
                                                                onClick={() => { setUploading(booking.reservation_id); fileInputRef.current?.click(); }}
                                                                disabled={!!uploading}
                                                                className="w-full bg-orange-500 text-white py-3 rounded-xl text-sm font-bold shadow-lg hover:bg-orange-600 transition-colors flex items-center justify-center gap-2"
                                                            >
                                                                <Upload size={18} />
                                                                {uploading === booking.reservation_id ? "جاري الرفع..." : "ارفع إيصال بنكك"}
                                                            </button>
                                                        </div>
                                                    ) : booking.status === 'PENDING_VERIFICATION' ? (
                                                       <button
                                                            disabled
                                                            className="flex-1 bg-blue-50 text-blue-600 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                                                        >
                                                            يتم المراجعة...
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => setSelectedTicket(booking)}
                                                            className="flex-1 bg-gray-900 dark:bg-primary text-white py-3 rounded-xl text-sm font-bold shadow-lg shadow-gray-200 dark:shadow-none hover:bg-primary dark:hover:bg-primary/80 transition-colors flex items-center justify-center gap-2"
                                                        >
                                                            <QrCode size={18} />
                                                            {t('myTrips.viewTicket')}
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleCancelBooking(booking.reservation_id)}
                                                        disabled={!!processing}
                                                        className={`flex-1 py-3 border rounded-xl text-red-500 font-bold text-sm transition-colors ${isDark ? 'border-slate-700 bg-slate-800 hover:bg-red-900/30 hover:border-red-800' : 'border-gray-200 bg-white hover:bg-red-50 hover:border-red-100'}`}
                                                    >
                                                        {t('myTrips.cancelBooking')}
                                                    </button>
                                                </>
                                            ) : (
                                                <button
                                                    onClick={() => setSelectedTicket(booking)}
                                                    className={`flex-1 border py-3 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 ${isDark ? 'bg-slate-800 border-slate-700 text-gray-300 hover:bg-slate-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                                                >
                                                    <Ticket size={18} />
                                                    {t('myTrips.details')}
                                                </button>
                                            )}
                                        </div>


                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* View Ticket Modal */}
            <Modal isOpen={!!selectedTicket} onClose={() => setSelectedTicket(null)} title={t('myTrips.eTicket')}>
                {selectedTicket && (
                    <TicketCard
                        passengerName={selectedTicket.passenger_name}
                        origin={selectedTicket.tripDetails?.origin || ''}
                        destination={selectedTicket.tripDetails?.destination || ''}
                        date={selectedTicket.tripDetails?.departure_time || ''}
                        time={selectedTicket.tripDetails?.departure_time || ''}
                        seats={selectedTicket.seats}
                        price={selectedTicket.total_amount}
                        reservationId={selectedTicket.reservation_id}
                        agencyName={selectedTicket.tripDetails?.agency?.name || t('app.name')}
                        busPlate={selectedTicket.tripDetails?.bus?.plate_number || '---'}
                    />
                )}
            </Modal>
            <input type="file" ref={fileInputRef} hidden onChange={handleFileSelect} accept="image/*" />
        </PageContainer>
    );
};
