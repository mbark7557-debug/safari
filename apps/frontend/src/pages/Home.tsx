import React, { useState, useEffect, useRef } from 'react';
import { Bus as BusIcon, Ticket, CheckCircle, ArrowRight, SlidersHorizontal, Bell, LogOut, AlertCircle, Moon, Sun, Copy, UploadCloud, Image as ImageIcon, X } from 'lucide-react';
import { Trip, FilterOptions } from '../types';
import { bookingApi, tripApi, notificationApi, paymentApi } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { Notifications } from '../components/Notifications';
import { Button, ListSkeleton, EmptyState, TicketCard, StickyHeader } from '../components/Common';
import { PageContainer } from '../layouts/PageContainer';
import { PageTransition, StaggerContainer, FadeInItem } from '../components/ui/Motion';
import { useAuth } from '../contexts/AuthContext';
import { events } from '../utils/events';

import { useLanguage } from '../i18n';
import { useTheme } from '../contexts/ThemeContext';
import { formatMoney } from '../utils/formatMoney';
import { generateTicketPDF, shareTicket } from '../utils/ticketPdf';
import { useSearchParams, useNavigate } from 'react-router-dom';

// Imported Sub-components
import { SearchForm } from '../features/home/SearchForm';
import { TripCard } from '../features/home/TripCard';
import { FilterModal } from '../features/home/FilterModal';
import { SeatMap } from '../features/home/SeatMap';

export const HomeView: React.FC = () => {
    const { user, refreshUser, logout } = useAuth();
    const currentUser = user!;
    const { showToast } = useToast();
    const { t, language } = useLanguage();
    const { isDark, toggleTheme } = useTheme();

    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    const handleStepChange = (newStep: 'search' | 'results' | 'seats' | 'payment' | 'ticket') => {
        if (newStep === 'search') {
            setSearchParams({});
        } else {
            setSearchParams({ step: newStep });
        }
    };

    const [searchResults, setSearchResults] = useState<Trip[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
    const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
    const [paymentProcessing, setPaymentProcessing] = useState(false);
    const [finalBookingId, setFinalBookingId] = useState('');
    const [receiptFile, setReceiptFile] = useState<File | null>(null);
    const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
    const [uploadingReceipt, setUploadingReceipt] = useState(false);
    const receiptInputRef = useRef<HTMLInputElement>(null);

    const handleReceiptSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            showToast('حجم الصورة يجب ألا يتجاوز 5 ميجابايت', 'error');
            return;
        }
        setReceiptFile(file);
        const reader = new FileReader();
        reader.onload = (ev) => setReceiptPreview(ev.target?.result as string);
        reader.readAsDataURL(file);
    };

    const handleRemoveReceipt = () => {
        setReceiptFile(null);
        setReceiptPreview(null);
        if (receiptInputRef.current) receiptInputRef.current.value = '';
    };
    const [promoDestination, setPromoDestination] = useState('');

    const [showNotifications, setShowNotifications] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showFilter, setShowFilter] = useState(false);

    const fetchUnread = () => notificationApi.unreadCount().then(setUnreadCount).catch(() => { });

    useEffect(() => {
        fetchUnread();
        const interval = setInterval(fetchUnread, 30000);
        return () => clearInterval(interval);
    }, []);

    // 🔔 الاستماع للإشعارات الجديدة وتحديث العداد فوراً
    useEffect(() => {
        const handleNewNotification = () => {
            fetchUnread(); // تحديث العداد فوراً عند وصول إشعار
        };
        events.on('new_notification', handleNewNotification);
        return () => events.off('new_notification', handleNewNotification);
    }, []);

    // Reset count when opening notifications
    useEffect(() => {
        if (showNotifications) setUnreadCount(0);
    }, [showNotifications]);



    const handleSearch = async (criteria: { from: string, to: string, date: string }) => {
        if (criteria.from === criteria.to) {
            showToast(t('toast.sameCity'), 'error');
            return;
        }

        setLoading(true);
        handleStepChange('results');

        try {
            const results = await tripApi.list({
                origin: criteria.from,
                destination: criteria.to
            });

            let filtered = results;
            if (criteria.date) {
                filtered = results.filter((t: Trip) => {
                    const tripDateStr = new Date(t.departure_time).toISOString().split('T')[0];
                    return tripDateStr === criteria.date;
                });
            }

            setSearchResults(filtered);
        } catch (error) {
            console.error("Search failed", error);
            showToast(t('toast.searchFailed'), 'error');
            setSearchResults([]);
        } finally {
            setLoading(false);
        }
    };

    const handlePromoClick = () => {
        setPromoDestination('port_sudan');
        handleSearch({ from: 'khartoum', to: 'port_sudan', date: '' });
        showToast(t('toast.promoActivated'), 'info');
    }

    const handleFilterApply = (opts: FilterOptions) => {
        let sorted = [...searchResults];
        if (opts.agency) {
            sorted = sorted.filter(t => t.agency?.agency_id === opts.agency);
        }
        if (opts.sort === 'price_asc') sorted.sort((a, b) => a.price - b.price);
        if (opts.sort === 'time_asc') sorted.sort((a, b) => new Date(a.departure_time).getTime() - new Date(b.departure_time).getTime());

        setSearchResults(sorted);
    }

    const handleConfirmSeats = (seats: number[]) => {
        setSelectedSeats(seats);
        handleStepChange('payment');
    }

    const handlePayment = async () => {
        if (!selectedTrip) return;

        setPaymentProcessing(true);

        try {
            const now = Date.now();
            const tripTime = new Date(selectedTrip.departure_time).getTime();
            if (tripTime <= now) {
                showToast(t('toast.tripEnded'), 'error');
                handleStepChange('results');
                return;
            }

            const latestTaken = await bookingApi.takenSeats(selectedTrip.trip_id);
            const conflicts = selectedSeats.filter(s => latestTaken.includes(s));
            if (conflicts.length > 0) {
                showToast(t('toast.seatsTaken'), 'error');
                handleStepChange('seats');
                return;
            }

            const booking = await bookingApi.create({
                tripId: selectedTrip.trip_id,
                seats: selectedSeats,
                paymentMethod: 'ELECTRONIC'
            });

            const bookingId = booking?.id || booking?.reservation_id || Date.now().toString();

            // رفع الإيصال إن وُجد
            if (receiptFile && bookingId) {
                setUploadingReceipt(true);
                try {
                    await paymentApi.uploadReceipt(bookingId, receiptFile);
                    showToast('تم رفع الإيصال بنجاح ✅', 'success');
                } catch (uploadErr: any) {
                    showToast('تم إنشاء الحجز لكن فشل رفع الإيصال: ' + (uploadErr.message || ''), 'error');
                } finally {
                    setUploadingReceipt(false);
                }
            }

            await refreshUser();
            setFinalBookingId(bookingId);
            setReceiptFile(null);
            setReceiptPreview(null);
            showToast(t('toast.bookingSuccess'), 'success');
            handleStepChange('ticket');

        } catch (e: any) {
            showToast(e.message || t('toast.paymentError'), 'error');
        } finally {
            setPaymentProcessing(false);
        }
    }

    // Determine the current step from URL search params or default to 'search'
    const currentStep = (searchParams.get('step') as any) || 'search';
    const step = currentStep;

    return (
        <PageContainer className={`pb-32 max-w-lg mx-auto ${isDark ? 'bg-slate-950' : 'bg-gray-50'}`} noPadding withStickyHeader withBottomNav>
            {step === 'search' && (
                <StickyHeader className="mb-4">
                    <div className="flex justify-between items-center gap-4">
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-[14px] p-0.5 shadow-md ring-2 hidden sm:block ${isDark ? 'bg-slate-800 ring-slate-700 shadow-none' : 'bg-white ring-white shadow-purple-100'}`}>
                                <img src={currentUser.profile_picture || `https://ui-avatars.com/api/?name=${currentUser.full_name}&background=6366F1&color=fff`} className="w-full h-full rounded-[12px] object-cover" alt="User" />
                            </div>
                            <div>
                                <h1 className={`text-base font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('common.welcome')}، {currentUser.full_name.split(' ')[0]} 👋</h1>
                                <p className={`text-[10px] font-bold ${isDark ? 'text-gray-400' : 'text-gray-400'}`}>{currentUser.email}</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            {/* Theme Toggle Button */}
                            <button
                                onClick={toggleTheme}
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm border hover:scale-105 transition-transform ${isDark ? 'bg-slate-800 border-slate-700 text-yellow-400 hover:bg-slate-700' : 'bg-white border-gray-100 text-gray-400 hover:text-yellow-500'}`}
                                title={isDark ? t('settings.lightMode') : t('settings.darkMode')}
                            >
                                {isDark ? <Sun size={20} /> : <Moon size={20} />}
                            </button>
                            <button onClick={() => setShowNotifications(true)} className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm border hover:scale-105 transition-transform relative group ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-100'}`}>
                                <Bell size={20} className={`${isDark ? 'text-gray-400' : 'text-gray-600'} group-hover:text-primary transition-colors`} />
                                {unreadCount > 0 && <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>}
                            </button>
                            <button onClick={logout} className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm border hover:scale-105 transition-transform group ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-100'}`} title={t('auth.logout')}>
                                <LogOut size={20} className={`${isDark ? 'text-gray-400' : 'text-gray-600'} group-hover:text-red-500 transition-colors rtl:rotate-180`} />
                            </button>
                        </div>
                    </div>
                </StickyHeader>
            )}

            <PageTransition>

                <Notifications isOpen={showNotifications} onClose={() => setShowNotifications(false)} userId={currentUser.user_id} />
                <FilterModal isOpen={showFilter} onClose={() => setShowFilter(false)} onApply={handleFilterApply} />

                {step === 'search' && (
                    <>
                        <SearchForm onSearch={handleSearch} initialTo={promoDestination} />

                        <div onClick={handlePromoClick} className="bg-[#1e1b4b] rounded-[32px] p-6 text-white shadow-xl shadow-purple-200 flex items-center justify-between relative overflow-hidden cursor-pointer group hover:-translate-y-1 transition-all duration-300">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10 group-hover:bg-white/10 transition-colors"></div>
                            <div className="relative z-10">
                                <div className="bg-white/10 w-fit px-3 py-1 rounded-full text-[10px] font-bold mb-2 border border-white/10">{t('home.specialOffer')} 🔥</div>
                                <p className="font-black text-2xl mb-1">{t('home.discount10')}</p>
                                <p className="text-sm opacity-80 font-medium">{t('home.onPortSudanTrips')}</p>
                            </div>
                            <div className="w-16 h-16 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg rotate-3 group-hover:rotate-12 transition-transform duration-300">
                                <Ticket className="text-white" size={32} />
                            </div>
                        </div>
                    </>
                )}

                {step === 'results' && (
                    <div className="animate-slide-up pt-4">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <button onClick={() => handleStepChange('search')} className={`w-10 h-10 rounded-xl shadow-sm flex items-center justify-center transition-colors ${isDark ? 'bg-slate-800 text-gray-300 hover:bg-slate-700' : 'bg-white text-gray-700 hover:bg-gray-50'}`}><ArrowRight size={20} className="rtl:rotate-180" /></button>
                                <h2 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('trips.availableTrips')}</h2>
                            </div>
                            <button onClick={() => setShowFilter(true)} className="w-10 h-10 bg-purple-50 text-primary rounded-xl flex items-center justify-center hover:bg-purple-100 transition-colors"><SlidersHorizontal size={20} /></button>
                        </div>

                        {loading ? (
                            <ListSkeleton />
                        ) : searchResults.length === 0 ? (
                            <EmptyState
                                icon={<BusIcon size={48} />}
                                title={t('trips.noTrips')}
                                description={t('trips.noTripsDesc')}
                                action={<Button variant="outline" onClick={() => handleStepChange('search')}>{t('common.searchAgain')}</Button>}
                            />
                        ) : (
                            <StaggerContainer className="space-y-4">
                                {searchResults.map(trip => (
                                    <FadeInItem key={trip.trip_id}>
                                        <TripCard trip={trip} onClick={() => { setSelectedTrip(trip); handleStepChange('seats'); }} />
                                    </FadeInItem>
                                ))}
                            </StaggerContainer>
                        )}
                    </div>
                )}

                {step === 'seats' && selectedTrip && (
                    <PageContainer className={`fixed inset-0 z-[60] ${isDark ? 'bg-slate-950' : 'bg-gray-50'}`} noPadding>
                        <SeatMap
                            trip={selectedTrip}
                            onConfirm={handleConfirmSeats}
                            onBack={() => handleStepChange('results')}
                        />
                    </PageContainer>
                )}

                {step === 'payment' && selectedTrip && (
                    <div className="animate-slide-up flex flex-col h-full pt-4">
                        <div className="flex items-center gap-3 mb-8">
                            <button onClick={() => handleStepChange('seats')} className={`w-10 h-10 rounded-xl shadow-sm flex items-center justify-center transition-colors ${isDark ? 'bg-slate-800 text-gray-300 hover:bg-slate-700' : 'bg-white text-gray-700 hover:bg-gray-50'}`}><ArrowRight size={20} className="rtl:rotate-180" /></button>
                            <h2 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('confirmation.title')}</h2>
                        </div>

                        <div className={`p-6 rounded-[32px] shadow-xl shadow-gray-100 mb-6 border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-100'}`}>
                            <h3 className={`font-black text-lg mb-6 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                <span className="w-1 h-6 bg-primary rounded-full"></span>
                                {t('booking.tripSummary')}
                            </h3>
                            <div className="space-y-4">
                                <div className={`flex justify-between items-center p-3 rounded-2xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                    <span className={`text-xs font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('trips.route')}</span>
                                    <span className={`font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{t(`cities.${selectedTrip.origin}`)} ← {t(`cities.${selectedTrip.destination}`)}</span>
                                </div>
                                <div className={`flex justify-between items-center p-3 rounded-2xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                    <span className={`text-xs font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('trips.date')}</span>
                                    <span className={`font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{new Date(selectedTrip.departure_time).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}</span>
                                </div>
                                <div className={`flex justify-between items-center p-3 rounded-2xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                    <span className={`text-xs font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('trips.seats')}</span>
                                    <span className={`font-black ${isDark ? 'text-white' : 'text-gray-900'}`} dir="ltr">{selectedSeats.join(', ')}</span>
                                </div>
                            </div>
                            <div className={`border-t border-dashed my-6 ${isDark ? 'border-slate-600' : 'border-gray-200'}`}></div>
                            <div className="flex justify-between items-center">
                                <span className={`font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('booking.totalAmount')}</span>
                                <span className="font-black text-3xl text-primary">{formatMoney(selectedTrip.price * selectedSeats.length, { showCurrency: true, locale: language })}</span>
                            </div>
                        </div>

                        <div className={`p-6 rounded-[32px] mb-4 border shadow-sm ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-gradient-to-br from-purple-50 to-white border-purple-100'}`}>
                            <div className="flex flex-col">
                                <span className={`text-sm font-bold flex items-center gap-2 ${isDark ? 'text-purple-300' : 'text-purple-900'}`}>التحويل البنكي (بنكك / كاش)</span>
                                <p className={`mt-2 text-xs font-semibold leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                    الرجاء تحويل المبلغ لحساب وكالة <span className="font-extrabold text-primary">{selectedTrip.agency?.name || 'سفرك'}</span> البنكي:
                                </p>
                                {selectedTrip.agency?.bankAccountNumber ? (
                                    <div className={`mt-4 p-4 rounded-2xl flex items-center justify-between border-2 border-dashed ${isDark ? 'bg-slate-900/50 border-slate-600' : 'bg-white border-purple-200'}`}>
                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-none mb-1">رقم الحساب البنكي</span>
                                            <span className={`text-xl font-black font-mono tracking-tighter ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} dir="ltr">{selectedTrip.agency.bankAccountNumber}</span>
                                        </div>
                                        <button 
                                            onClick={() => {
                                                navigator.clipboard.writeText(selectedTrip.agency?.bankAccountNumber || '');
                                                showToast('تم نسخ رقم الحساب', 'success');
                                            }}
                                            className={`p-3 rounded-xl transition-all active:scale-95 ${isDark ? 'bg-slate-700 text-gray-300 hover:bg-slate-600' : 'bg-purple-50 text-primary hover:bg-primary hover:text-white'}`}
                                        >
                                            <Copy size={18} />
                                        </button>
                                    </div>
                                ) : (
                                    <div className={`mt-3 p-3 rounded-xl text-xs font-bold flex items-start gap-2 ${isDark ? 'bg-amber-900/20 border border-amber-700/30 text-amber-400' : 'bg-amber-50 border border-amber-100 text-amber-700'}`}>
                                        <AlertCircle size={14} className="mt-0.5 shrink-0" />
                                        <span>رقم الحساب البنكي غير متوفر للوكالة حالياً. الرجاء مراجعة الموظف في الكاونتر.</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* حقل رفع صورة الإيصال */}
                        <div className={`p-5 rounded-[28px] mb-6 border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-100'}`}>
                            <p className={`text-sm font-bold mb-3 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                                <UploadCloud size={16} className="text-primary" />
                                رفع صورة الإيصال / إشعار التحويل
                            </p>
                            <p className={`text-[10px] mb-3 font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                بعد إتمام التحويل، ارفع صورة الإيصال هنا لتسريع تأكيد حجزك.
                            </p>

                            {receiptPreview ? (
                                <div className="relative">
                                    <img
                                        src={receiptPreview}
                                        alt="الإيصال"
                                        className="w-full h-40 object-cover rounded-2xl border-2 border-primary/30"
                                    />
                                    <button
                                        onClick={handleRemoveReceipt}
                                        className="absolute top-2 left-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md hover:bg-red-600 transition-colors"
                                    >
                                        <X size={14} />
                                    </button>
                                    <div className={`mt-2 text-[10px] font-bold flex items-center gap-1 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                                        <CheckCircle size={12} /> {receiptFile?.name}
                                    </div>
                                </div>
                            ) : (
                                <button
                                    onClick={() => receiptInputRef.current?.click()}
                                    className={`w-full h-28 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${isDark ? 'border-slate-600 text-gray-400 hover:border-primary hover:text-primary' : 'border-gray-200 text-gray-400 hover:border-primary hover:text-primary'}`}
                                >
                                    <ImageIcon size={28} />
                                    <span className="text-xs font-bold">اضغط لاختيار صورة الإيصال</span>
                                    <span className="text-[10px] opacity-70">(اختياري - يمكنك رفعه لاحقاً من حجوزاتي)</span>
                                </button>
                            )}

                            <input
                                ref={receiptInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleReceiptSelect}
                            />
                        </div>

                        <Button
                            onClick={handlePayment}
                            disabled={paymentProcessing || uploadingReceipt}
                            className="w-full py-4 text-lg shadow-xl shadow-purple-200 mb-4"
                        >
                            {(paymentProcessing || uploadingReceipt) ? (uploadingReceipt ? 'جاري رفع الإيصال...' : t('confirmation.processing')) : "تأكيد وإصدار الحجز"}
                        </Button>
                    </div>
                )}

                {step === 'ticket' && selectedTrip && (
                    <div className="animate-slide-up pt-10">
                        <div className="text-center mb-8">
                            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg ring-4 ${isDark ? 'bg-emerald-900/40 text-emerald-400 shadow-emerald-900/30 ring-slate-700' : 'bg-emerald-100 text-emerald-600 shadow-emerald-100 ring-white'}`}>
                                <CheckCircle size={40} />
                            </div>
                            <h2 className={`text-3xl font-black mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('confirmation.successTitle')}</h2>
                            <p className="text-gray-500 font-medium">{t('confirmation.successMessage')}</p>
                        </div>

                        <TicketCard
                            passengerName={currentUser.full_name}
                            origin={t(`cities.${selectedTrip.origin}`)}
                            destination={t(`cities.${selectedTrip.destination}`)}
                            date={selectedTrip.departure_time}
                            time={selectedTrip.departure_time}
                            seats={selectedSeats}
                            price={selectedTrip.price * selectedSeats.length}
                            reservationId={finalBookingId}
                            agencyName={selectedTrip.agency?.name || 'سفرك'}
                            busPlate={selectedTrip.bus?.plate_number || '---'}
                            onDownload={() => {
                                generateTicketPDF({
                                    passengerName: currentUser.full_name,
                                    origin: t(`cities.${selectedTrip.origin}`),
                                    destination: t(`cities.${selectedTrip.destination}`),
                                    date: selectedTrip.departure_time,
                                    time: selectedTrip.departure_time,
                                    seats: selectedSeats,
                                    price: selectedTrip.price * selectedSeats.length,
                                    reservationId: finalBookingId,
                                    agencyName: selectedTrip.agency?.name || 'سفرك',
                                    busPlate: selectedTrip.bus?.plate_number || '---',
                                });
                                showToast(t('common.downloaded') || 'تم تحميل التذكرة', 'success');
                            }}
                            onShare={async () => {
                                const success = await shareTicket({
                                    passengerName: currentUser.full_name,
                                    origin: t(`cities.${selectedTrip.origin}`),
                                    destination: t(`cities.${selectedTrip.destination}`),
                                    date: selectedTrip.departure_time,
                                    time: selectedTrip.departure_time,
                                    seats: selectedSeats,
                                    price: selectedTrip.price * selectedSeats.length,
                                    reservationId: finalBookingId,
                                    agencyName: selectedTrip.agency?.name || 'سفرك',
                                    busPlate: selectedTrip.bus?.plate_number || '---',
                                });
                                if (success && !navigator.share) {
                                    showToast(t('common.copied') || 'تم نسخ التذكرة', 'success');
                                }
                            }}
                        />

                        <Button variant="outline" className={`mt-8 border-none shadow-sm py-4 ${isDark ? 'bg-slate-800 text-gray-300 hover:bg-slate-700' : 'bg-white text-gray-600 hover:bg-gray-50'}`} onClick={() => { setSelectedTrip(null); handleStepChange('search'); }}>
                            {t('confirmation.backHome')}
                        </Button>
                    </div>
                )}
            </PageTransition>
        </PageContainer>
    );
};
