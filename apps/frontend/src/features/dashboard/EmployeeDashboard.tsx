import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bus, Calendar, Clock, Edit, XCircle, ArrowRight, Search, Coins, CheckCircle, User, AlertCircle, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { StorageService } from '../../services/storage';
import { Trip, Bus as BusType, Reservation, BusLayout } from '../../types';
import { CITY_KEYS } from '../../constants';
import { Input, Button, Select, Badge, ListSkeleton, EmptyState, StickyHeader } from '../../components/Common';
import { StaggerContainer, FadeInItem, PageTransition } from '../../components/ui/Motion';
import { PortalModal } from '../../layouts/PortalModal';
import { PageContainer } from '../../layouts/PageContainer';
import { IsometricSeatMap } from '../../components/IsometricSeatMap';
import { SudaneseLicensePlateInput } from '../../components/SudaneseLicensePlateInput';
import { useLanguage } from '../../i18n';


export const EmployeeDashboard: React.FC<{ agencyId: string, userId: string, activeTab: 'operations' | 'counter' | 'manifest' }> = ({ agencyId, userId, activeTab }) => {
    const { showToast } = useToast();
    const { t } = useLanguage();
    const { user: currentUser } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const viewMode = (searchParams.get('view') as 'list' | 'add_bus' | 'add_trip' | 'edit_trip') || 'list';

    const setViewMode = (mode: string) => {
        setSearchParams(prev => {
            prev.set('view', mode);
            return prev;
        });
    };

    // Initialize ALL state hooks unconditionally (React Hook Rules)
    const [buses, setBuses] = useState<BusType[]>([]);
    const [trips, setTrips] = useState<Trip[]>([]);
    const [opsLoading, setOpsLoading] = useState(false);
    const [newBus, setNewBus] = useState({ plate: '', model: '', capacity: '45', layout: 'standard' });
    const [newTrip, setNewTrip] = useState<Partial<Trip>>({ origin: 'khartoum', destination: 'wad_madani' });
    const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
    const [processing, setProcessing] = useState(false);

    const [isRecurring, setIsRecurring] = useState(false);
    const [recurrenceFreq, setRecurrenceFreq] = useState<'daily' | 'weekly'>('daily');
    const [recurrenceCount, setRecurrenceCount] = useState(5);

    const [searchCriteria, setSearchCriteria] = useState({ from: 'khartoum', to: 'wad_madani' });
    const [counterTrips, setCounterTrips] = useState<Trip[]>([]);
    const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
    const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
    const [passengerName, setPassengerName] = useState('');
    const [bookedSeats, setBookedSeats] = useState<number[]>([]);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loadingTrips, setLoadingTrips] = useState(false);

    useEffect(() => {
        if (activeTab === 'operations' && agencyId) loadOpsData();
    }, [activeTab, agencyId]);

    const loadOpsData = async () => {
        setOpsLoading(true);
        try {
            const b = await StorageService.getAgencyBuses(agencyId);
            const t = await StorageService.getAgencyTrips(agencyId);
            setBuses(b);
            setTrips(t);
        } catch (e) {
            showToast(t('toastMessages.fleetLoadFailed'), 'error');
        }
        setOpsLoading(false);
    };

    const handleAddBus = async () => {
        if (!newBus.plate || !newBus.model) {
            showToast(t('toastMessages.enterBusData'), 'error');
            return;
        }
        setProcessing(true);
        try {
            await StorageService.addBus({
                bus_id: 'b-' + Date.now(),
                agency_id: agencyId,
                plate_number: newBus.plate,
                model: newBus.model,
                capacity: parseInt(newBus.capacity),
                layout: newBus.layout as BusLayout,
                status: 'active'
            });
            showToast(t('toastMessages.busAdded'), 'success');
            await loadOpsData();
            setViewMode('list');
            setNewBus({ plate: '', model: '', capacity: '45', layout: 'standard' });
        } catch (e: any) {
            showToast(e.message || t('toastMessages.busAddFailed'), 'error');
        } finally {
            setProcessing(false);
        }
    }

    const handleDeleteBus = async (id: string) => {
        if (!window.confirm(t('confirmation.areYouSure'))) return;
        try {
            await StorageService.deleteBus(id);
            showToast(t('toastMessages.busDeleted'), 'success');
            loadOpsData();
        } catch (e: any) {
            showToast(e.message || t('toastMessages.busDeleteFailed'), 'error');
        }
    }

    const handleSaveTrip = async () => {
        if (!newTrip.bus_id || !newTrip.origin || !newTrip.destination || !newTrip.departure_time || !newTrip.price) {
            console.error('Missing fields:', newTrip);
            showToast(t('toastMessages.fillAllFields'), 'error');
            return;
        }
        if (newTrip.origin === newTrip.destination) {
            showToast(t('toastMessages.sameCityError'), 'error');
            return;
        }
        if (new Date(newTrip.departure_time).getTime() <= Date.now()) {
            showToast(t('toastMessages.futureDateRequired'), 'error');
            return;
        }
        if (newTrip.price <= 0) {
            showToast(t('toastMessages.pricePositive'), 'error');
            return;
        }
        setProcessing(true);
        try {
            if (viewMode === 'edit_trip' && editingTrip) {
                showToast(t('toastMessages.editNotAvailable'), 'info');
            } else {
                const bus = buses.find(b => b.bus_id === newTrip.bus_id);
                const tripToAdd: Trip = {
                    trip_id: 't-' + Date.now(),
                    bus_id: newTrip.bus_id,
                    origin: newTrip.origin,
                    destination: newTrip.destination,
                    departure_time: newTrip.departure_time,
                    arrival_time: new Date(new Date(newTrip.departure_time).getTime() + 5 * 3600000).toISOString(),
                    price: newTrip.price,
                    status: 'scheduled',
                    bus: bus,
                    agency: undefined
                };
                await StorageService.addTrip(tripToAdd, isRecurring ? { frequency: recurrenceFreq, count: recurrenceCount } : undefined);
                showToast(isRecurring ? `${recurrenceCount} ${t('toastMessages.tripsScheduled')}` : t('toastMessages.tripScheduled'), 'success');
            }
            setNewTrip({});
            setIsRecurring(false);
            setProcessing(false);
            loadOpsData();
            setViewMode('list');
        } catch (e: any) {
            showToast(e.message || t('toastMessages.tripSaveFailed'), 'error');
        } finally {
            setProcessing(false);
        }
    };

    const handleUpdateTrip = async () => {
        if (!editingTrip) return;
        setProcessing(true);
        try {
            await StorageService.updateTrip(editingTrip.trip_id, editingTrip);
            showToast(t('toastMessages.tripUpdated'), 'success');
            await loadOpsData();
            setViewMode('list');
            setEditingTrip(null);
        } catch (e: any) {
            showToast(e.message, 'error');
        } finally {
            setProcessing(false);
        }
    }

    const handleCancelTrip = async (id: string) => {
        if (!window.confirm(t('toastMessages.confirmCancelTrip'))) return;
        try {
            await StorageService.cancelTrip(id);
            showToast(t('toastMessages.tripCancelled'), 'success');
            loadOpsData();
        } catch (e: any) {
            showToast(e.message || t('toastMessages.cancelFailed'), 'error');
        }
    }

    const handleSearch = async () => {
        setLoadingTrips(true);
        const all = await StorageService.getTrips();
        const filtered = all.filter(t => t.origin === searchCriteria.from && t.destination === searchCriteria.to);
        setCounterTrips(filtered);
        setSelectedTrip(null);
        setLoadingTrips(false);
    }

    const handleTripSelect = async (trip: Trip) => {
        setSelectedTrip(trip);
        setPassengerName('');
        setSelectedSeats([]);
        const bookings = await StorageService.getBookingsForTrip(trip.trip_id);
        setBookedSeats(bookings.flatMap(b => b.seats));
    }

    const refreshSeats = async (tripId: string) => {
        const bookings = await StorageService.getBookingsForTrip(tripId);
        setBookedSeats(bookings.flatMap(b => b.seats));
    }

    const handleCashBooking = async () => {
        if (!passengerName || selectedSeats.length === 0 || !selectedTrip) return;
        if (passengerName.length < 3) {
            showToast(t('toastMessages.passengerNameShort'), 'error');
            return;
        }
        setProcessing(true);

        try {
            // استخدام الـ cash booking endpoint الصحيح
            await StorageService.createCashBooking(
                selectedTrip.trip_id,
                selectedSeats,
                passengerName
            );
            showToast(t('toastMessages.bookingSuccess'), 'success');
            setShowConfirm(false);
            setPassengerName('');
            setSelectedSeats([]);
            await refreshSeats(selectedTrip.trip_id);
        } catch (e: any) {
            showToast(e.message || t('toastMessages.bookingError'), 'error');
            await refreshSeats(selectedTrip.trip_id);
        } finally {
            setProcessing(false);
        }
    }

    return (
        <div className="p-6">
            {activeTab === 'operations' && (
                <StaggerContainer className="space-y-6">
                    {viewMode === 'list' && (
                        <>
                            <div className="grid grid-cols-2 gap-4 mb-10">
                                <button onClick={() => setViewMode('add_bus')} className="p-6 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-[32px] flex flex-col items-center gap-4 hover:border-primary hover:shadow-xl hover:shadow-purple-100/50 dark:hover:shadow-purple-900/20 group transition-all duration-300 hover:-translate-y-1">
                                    <div className="bg-purple-50 dark:bg-purple-900/30 p-5 rounded-2xl text-primary group-hover:scale-110 transition-transform group-hover:bg-primary group-hover:text-white shadow-sm"><Bus size={28} /></div>
                                    <span className="text-base font-black text-gray-800 dark:text-gray-200">{t('employeeDashboard.addNewBus')}</span>
                                </button>
                                <button onClick={() => { if (buses.length === 0) { showToast(t('toastMessages.addBusFirst'), 'error'); return; } setViewMode('add_trip'); }} className="p-6 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-[32px] flex flex-col items-center gap-4 hover:border-secondary hover:shadow-xl hover:shadow-emerald-100/50 dark:hover:shadow-emerald-900/20 group transition-all duration-300 hover:-translate-y-1">
                                    <div className="bg-emerald-50 dark:bg-emerald-900/30 p-5 rounded-2xl text-secondary group-hover:scale-110 transition-transform group-hover:bg-secondary group-hover:text-white shadow-sm"><Calendar size={28} /></div>
                                    <span className="text-base font-black text-gray-800 dark:text-gray-200">{t('employeeDashboard.scheduleTripTitle')}</span>
                                </button>
                            </div>

                            <div className="mb-10">
                                <h3 className="font-black mb-6 text-gray-900 dark:text-white px-2 flex items-center gap-3 text-xl">
                                    <div className="p-2 bg-purple-100 dark:bg-purple-900/40 rounded-xl text-primary"><Calendar size={20} /></div>
                                    {t('employeeDashboard.scheduledTrips')}
                                </h3>
                                {opsLoading ? <ListSkeleton /> : (
                                    <div className="space-y-4">
                                        {trips.length === 0 ? <EmptyState title={t('employeeDashboard.noTrips')} description={t('employeeDashboard.startScheduling')} icon={<Calendar size={40} />} /> : trips.map(trip => (
                                            <FadeInItem key={trip.trip_id} className={`glass-card p-6 rounded-[28px] border border-white/60 flex flex-col sm:flex-row justify-between items-center gap-4 transition-all group relative overflow-hidden ${trip.status === 'cancelled' ? 'bg-gray-50/80 grayscale-[0.5]' : 'hover:shadow-lg hover:border-primary/30'}`}>
                                                {trip.status === 'cancelled' && (
                                                    <div className="absolute top-0 left-0 w-full h-full bg-white/30 backdrop-blur-[1px] z-10 flex items-center justify-center pointer-events-none">
                                                        <div className="border-4 border-red-500/50 text-red-600 font-black text-2xl px-6 py-2 rounded-xl -rotate-12 shadow-xl opacity-80">
                                                            {t('employeeDashboard.cancelled')}
                                                        </div>
                                                    </div>
                                                )}
                                                <div className={`w-full sm:w-auto ${trip.status === 'cancelled' ? 'opacity-50' : ''}`}>
                                                    <div className="flex items-center gap-4 mb-3">
                                                        <span className="font-black text-xl text-gray-900">{trip.origin}</span>
                                                        <span className="text-gray-300 group-hover:text-primary transition-colors">
                                                            <div className="flex flex-col items-center">
                                                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{t('employeeDashboard.to')}</span>
                                                                <ArrowRight size={20} />
                                                            </div>
                                                        </span>
                                                        <span className="font-black text-xl text-primary">{trip.destination}</span>
                                                        {trip.status === 'delayed' && <Badge variant="warning">{t('employeeDashboard.delayed')}</Badge>}
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-gray-500">
                                                        <span className="bg-gray-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5"><Calendar size={14} /> {new Date(trip.departure_time).toLocaleDateString('ar-EG')}</span>
                                                        <span className="bg-gray-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5"><Clock size={14} /> {new Date(trip.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                        <span className="flex items-center gap-1.5 bg-purple-50 text-primary px-3 py-1.5 rounded-lg"><Bus size={14} /> {trip.bus?.plate_number}</span>
                                                    </div>
                                                </div>
                                                <div className="flex gap-2 z-20 relative w-full sm:w-auto justify-end">
                                                    <button onClick={() => { setEditingTrip(trip); setViewMode('edit_trip'); }} disabled={trip.status === 'cancelled'} className="p-3.5 bg-blue-50 text-blue-600 hover:bg-blue-500 hover:text-white rounded-2xl transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400" title={t('employeeDashboard.editTrip')}><Edit size={20} /></button>
                                                    <button onClick={() => handleCancelTrip(trip.trip_id)} disabled={trip.status === 'cancelled'} className="p-3.5 bg-red-50 text-red-600 hover:bg-red-500 hover:text-white rounded-2xl transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400" title={t('employeeDashboard.cancelAndRefund')}><XCircle size={20} /></button>
                                                </div>
                                            </FadeInItem>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div>
                                <h3 className="font-black mb-6 text-gray-900 dark:text-white px-2 flex items-center gap-3 text-xl">
                                    <div className="p-2 bg-gray-100 dark:bg-slate-700 rounded-xl text-gray-600 dark:text-gray-400"><Bus size={20} /></div>
                                    {t('employeeDashboard.busFleet')}
                                </h3>
                                {opsLoading ? <ListSkeleton /> : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {buses.length === 0 ? <div className="col-span-full text-center text-gray-400 py-4 font-bold">{t('employeeDashboard.noBuses')}</div> : buses.map(b => (
                                            <FadeInItem key={b.bus_id} className="bg-white dark:bg-slate-800 p-5 rounded-[24px] border border-gray-100 dark:border-slate-700 flex justify-between items-center hover:border-primary/30 dark:hover:border-primary/50 hover:shadow-md dark:hover:shadow-slate-900/50 transition-all group">
                                                <div>
                                                    <div className="flex items-center gap-3 mb-1">
                                                        <span className="font-black text-gray-900 dark:text-white text-lg">{b.plate_number}</span>
                                                        <Badge>{b.layout === 'vip' ? 'VIP' : t('employeeDashboard.standard')}</Badge>
                                                    </div>
                                                    <p className="text-xs font-bold text-gray-400">{b.model} • {b.capacity} {t('employeeDashboard.passenger')}</p>
                                                </div>
                                                <button onClick={() => handleDeleteBus(b.bus_id)} className="p-3 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={20} /></button>
                                            </FadeInItem>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    {viewMode === 'add_bus' && (
                        <div className="glass-panel bg-white dark:bg-slate-800/95 p-8 rounded-[40px] shadow-xl animate-slide-up border border-gray-200 dark:border-slate-700 max-w-2xl mx-auto">
                            <h3 className="font-black mb-8 text-2xl text-gray-900 dark:text-white flex items-center gap-3">
                                <div className="p-3 bg-purple-100 rounded-2xl text-primary"><Bus size={24} /></div>
                                {t('employeeDashboard.newBusData')}
                            </h3>
                            <div className="space-y-6">
                                <label className="block text-sm font-bold text-gray-700 mb-2">{t('employeeDashboard.plateNumber')}</label>
                                <SudaneseLicensePlateInput
                                    value={newBus.plate}
                                    onChange={(val) => setNewBus({ ...newBus, plate: val })}
                                />

                                <Input label={t('employeeDashboard.model')} value={newBus.model} onChange={e => setNewBus({ ...newBus, model: e.target.value })} placeholder={t('employeeDashboard.modelPlaceholder')} />
                                <div className="grid grid-cols-2 gap-6">
                                    <Select label={t('employeeDashboard.capacity')} value={newBus.capacity} onChange={e => setNewBus({ ...newBus, capacity: e.target.value })}>
                                        <option value="45">45 {t('employeeDashboard.passenger')}</option>
                                        <option value="30">30 {t('employeeDashboard.passenger')}</option>
                                        <option value="50">50 {t('employeeDashboard.passenger')}</option>
                                    </Select>
                                    <Select label="التصميم" value={newBus.layout} onChange={e => setNewBus({ ...newBus, layout: e.target.value })}>
                                        <option value="standard">قياسي (Standard)</option>
                                        <option value="vip">درجة أولى (VIP)</option>
                                    </Select>
                                </div>
                                <div className="flex gap-4 mt-8 pt-4 border-t border-gray-100">
                                    <Button variant="outline" onClick={() => setViewMode('list')} className="flex-1 py-4 text-base">إلغاء</Button>
                                    <Button onClick={handleAddBus} loading={processing} className="flex-[2] py-4 text-base shadow-xl shadow-purple-200 hover:shadow-purple-300 hover:-translate-y-1">حفظ البص</Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {viewMode === 'add_trip' && (
                        <div className="glass-panel bg-white dark:bg-slate-800/95 p-8 rounded-[40px] shadow-xl animate-slide-up border border-gray-200 dark:border-slate-700 max-w-2xl mx-auto">
                            <h3 className="font-black mb-8 text-2xl text-gray-900 dark:text-white flex items-center gap-3">
                                <div className="p-3 bg-emerald-100 rounded-2xl text-secondary"><Calendar size={24} /></div>
                                جدولة رحلة جديدة
                            </h3>
                            <div className="space-y-6">
                                <Select label="البص" value={newTrip.bus_id || ''} onChange={e => setNewTrip({ ...newTrip, bus_id: e.target.value })}>
                                    <option value="">اختر البص...</option>
                                    {buses.map(b => <option key={b.bus_id} value={b.bus_id}>{b.model} - {b.plate_number}</option>)}
                                </Select>
                                <div className="grid grid-cols-2 gap-6">
                                    <Select label="من" value={newTrip.origin || 'khartoum'} onChange={e => setNewTrip({ ...newTrip, origin: e.target.value })}>
                                        {CITY_KEYS.map(c => <option key={c} value={c}>{t(`cities.${c}`)}</option>)}
                                    </Select>
                                    <Select label="إلى" value={newTrip.destination || 'wad_madani'} onChange={e => setNewTrip({ ...newTrip, destination: e.target.value })}>
                                        {CITY_KEYS.map(c => <option key={c} value={c}>{t(`cities.${c}`)}</option>)}
                                    </Select>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <Input label="التاريخ والوقت" type="datetime-local" value={newTrip.departure_time ? new Date(newTrip.departure_time).toISOString().slice(0, 16) : ''} onChange={e => setNewTrip({ ...newTrip, departure_time: e.target.value })} />
                                    <Input
                                        label="سعر التذكرة"
                                        type="number"
                                        value={newTrip.price || ''}
                                        onChange={e => setNewTrip({ ...newTrip, price: Number(e.target.value) })}
                                        placeholder="0"
                                        icon={<span className="text-gray-500 font-bold text-xs">ج.س</span>}
                                    />
                                </div>

                                <div className="bg-purple-50/50 p-5 rounded-[24px] border border-purple-100 space-y-4 transition-all">
                                    <div className="flex items-center justify-between cursor-pointer" onClick={() => setIsRecurring(!isRecurring)}>
                                        <div className="flex items-center gap-3">
                                            <div dir="ltr" className={`w-12 h-7 rounded-full p-1 transition-colors duration-300 ${isRecurring ? 'bg-primary' : 'bg-gray-300'}`}>
                                                <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-300 ${isRecurring ? 'translate-x-5' : 'translate-x-0'}`}></div>
                                            </div>
                                            <span className="font-bold text-gray-700">تكرار هذه الرحلة</span>
                                        </div>
                                        {isRecurring && <span className="text-xs text-primary font-bold bg-white px-3 py-1 rounded-full shadow-sm">مفعل</span>}
                                    </div>

                                    {isRecurring && (
                                        <div className="grid grid-cols-2 gap-4 animate-fade-in pt-2">
                                            <Select label="التكرار" value={recurrenceFreq} onChange={e => setRecurrenceFreq(e.target.value as any)}>
                                                <option value="daily">يومياً</option>
                                                <option value="weekly">أسبوعياً</option>
                                            </Select>
                                            <Input
                                                label="عدد المرات"
                                                type="number"
                                                min="2"
                                                max="30"
                                                value={recurrenceCount}
                                                onChange={e => setRecurrenceCount(Number(e.target.value))}
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-4 mt-8 pt-4 border-t border-gray-100">
                                    <Button variant="outline" onClick={() => setViewMode('list')} className="flex-1 py-4 text-base">إلغاء</Button>
                                    <Button onClick={handleSaveTrip} loading={processing} className="flex-[2] py-4 text-base shadow-xl shadow-purple-200 hover:shadow-purple-300 hover:-translate-y-1">نشر الرحلة</Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {viewMode === 'edit_trip' && editingTrip && (
                        <div className="glass-panel bg-white dark:bg-slate-800/95 p-8 rounded-[40px] shadow-xl animate-slide-up border border-gray-200 dark:border-slate-700 max-w-2xl mx-auto">
                            <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl mb-8 text-sm text-amber-800 font-bold flex items-start gap-3">
                                <AlertCircle size={24} className="shrink-0 text-amber-600" />
                                <p className="pt-0.5">تنبيه: تعديل الوقت أو الحالة سيرسل إشعارات فورية للركاب. يرجى توخي الحذر عند إجراء التغييرات.</p>
                            </div>
                            <h3 className="font-black mb-8 text-2xl text-gray-900">تعديل الرحلة</h3>
                            <div className="space-y-6">
                                <Select label="حالة الرحلة" value={editingTrip.status} onChange={e => setEditingTrip({ ...editingTrip, status: e.target.value as any })}>
                                    <option value="scheduled">مجدولة (Scheduled)</option>
                                    <option value="delayed">مؤجلة (Delayed)</option>
                                    <option value="departed">غادرت (Departed)</option>
                                </Select>

                                <Select label="البص (تغيير في حالة العطل)" value={editingTrip.bus_id} onChange={e => setEditingTrip({ ...editingTrip, bus_id: e.target.value })}>
                                    {buses.map(b => <option key={b.bus_id} value={b.bus_id}>{b.model} - {b.plate_number}</option>)}
                                </Select>

                                <Input
                                    label="وقت المغادرة الجديد"
                                    type="datetime-local"
                                    value={new Date(editingTrip.departure_time).toISOString().slice(0, 16)}
                                    onChange={e => setEditingTrip({ ...editingTrip, departure_time: e.target.value })}
                                />
                                <Input
                                    label="سعر التذكرة (للحجوزات الجديدة)"
                                    type="number"
                                    value={editingTrip.price.toString()}
                                    onChange={e => setEditingTrip({ ...editingTrip, price: parseInt(e.target.value) })}
                                />

                                <div className="flex gap-4 mt-8 pt-4 border-t border-gray-100">
                                    <Button variant="outline" onClick={() => { setViewMode('list'); setEditingTrip(null); }} className="flex-1 py-4 text-base">إلغاء</Button>
                                    <Button onClick={handleUpdateTrip} loading={processing} className="flex-[2] py-4 text-base shadow-xl shadow-purple-200">حفظ التعديلات</Button>
                                </div>
                            </div>
                        </div>
                    )}
                </StaggerContainer>
            )}

            {activeTab === 'counter' && (
                <StaggerContainer className="space-y-6">
                    {!selectedTrip ? (
                        <div className="glass-panel dark:bg-slate-800/50 p-8 rounded-[40px] shadow-sm dark:shadow-slate-900/30 mb-6 border border-white/60 dark:border-slate-700 max-w-3xl mx-auto">
                            <h3 className="font-black mb-8 text-2xl text-gray-900 dark:text-white flex items-center gap-3">
                                <div className="p-3 bg-purple-100 dark:bg-purple-900/40 rounded-2xl text-primary"><Coins size={24} /></div>
                                {t('counterSales.title')}
                            </h3>
                            <div className="grid grid-cols-2 gap-6 mb-8">
                                <Select label="من" value={searchCriteria.from} onChange={e => setSearchCriteria({ ...searchCriteria, from: e.target.value })}>
                                    {CITY_KEYS.map(c => <option key={c} value={c}>{t(`cities.${c}`)}</option>)}
                                </Select>
                                <Select label="إلى" value={searchCriteria.to} onChange={e => setSearchCriteria({ ...searchCriteria, to: e.target.value })}>
                                    {CITY_KEYS.map(c => <option key={c} value={c}>{t(`cities.${c}`)}</option>)}
                                </Select>
                            </div>
                            <Button onClick={handleSearch} loading={loadingTrips} className="mb-10 w-full py-4 text-base shadow-xl shadow-purple-200 dark:shadow-purple-900/30 hover:shadow-purple-300 dark:hover:shadow-purple-800/40 hover:-translate-y-1">
                                <Search size={20} className="mr-2" />
                                {t('counterSales.searchTrips')}
                            </Button>

                            <div className="space-y-4">
                                {counterTrips.map(trip => (
                                    <FadeInItem key={trip.trip_id} onClick={() => {
                                        handleTripSelect(trip);
                                        setSearchParams(prev => {
                                            prev.set('step', 'seats');
                                            return prev;
                                        });
                                    }} className="p-6 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-[24px] hover:border-primary cursor-pointer transition-all hover:shadow-lg hover:shadow-purple-100/50 dark:hover:shadow-purple-900/20 group flex justify-between items-center">
                                        <div>
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="font-black text-gray-900 dark:text-white text-xl">{new Date(trip.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                <span className="text-sm font-bold text-gray-400">{new Date(trip.departure_time).toLocaleDateString('ar-EG')}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-gray-400">
                                                <Bus size={14} />
                                                <span>{trip.bus?.model}</span>
                                                <span className="bg-gray-100 dark:bg-slate-700 px-2 py-0.5 rounded text-[10px]">{trip.bus?.layout === 'vip' ? 'VIP' : t('employeeDashboard.standard')}</span>
                                            </div>
                                        </div>
                                        <div className="text-left">
                                            <Badge variant="success">{trip.price.toLocaleString()} {t('currency.sdgShort')}</Badge>
                                        </div>
                                    </FadeInItem>
                                ))}
                                {counterTrips.length === 0 && !loadingTrips && <EmptyState title="لا توجد نتائج" description="حاول تغيير معايير البحث للعثور على رحلات" icon={<Search size={40} />} />}
                            </div>
                        </div>
                    ) : (
                        <PageContainer className="bg-gray-50 pb-0" noPadding withStickyHeader>
                            {/* Header */}
                            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-gray-200 dark:border-slate-700 p-4 pt-[env(safe-area-inset-top)] sticky top-0 z-20 flex justify-between items-center">
                                <button
                                    onClick={() => {
                                        setSelectedTrip(null);
                                        setSearchParams(prev => {
                                            prev.delete('step');
                                            return prev;
                                        });
                                    }}
                                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                >
                                    <ArrowRight size={24} className="text-gray-600" />
                                </button>
                                <div className="text-center">
                                    <h3 className="font-black text-gray-900 text-lg">{t(`cities.${selectedTrip.origin}`)} ← {t(`cities.${selectedTrip.destination}`)}</h3>
                                    <p className="text-xs font-bold text-gray-500">{new Date(selectedTrip.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {selectedTrip.price.toLocaleString()} ج.س</p>
                                </div>
                                <div className="w-10"></div> {/* Spacer for centering */}
                            </div>

                            {/* Seat Map Container */}
                            <div className="flex-1 overflow-y-auto overflow-x-hidden relative bg-slate-50">
                                <div className="min-h-full py-2 px-2 flex flex-col items-center justify-center">
                                    <div className="w-full max-w-md mx-auto perspective-[1000px]">
                                        <IsometricSeatMap
                                            totalSeats={selectedTrip.bus?.capacity || 45}
                                            layout={selectedTrip.bus?.layout || 'standard'}
                                            bookedSeats={bookedSeats}
                                            selectedSeats={selectedSeats}
                                            onToggle={(seat) => {
                                                if (selectedSeats.includes(seat)) setSelectedSeats(prev => prev.filter(s => s !== seat));
                                                else setSelectedSeats(prev => [...prev, seat]);
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>


                            {/* Bottom Action Bar */}
                            <div className="bg-white border-t border-gray-200 p-4 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-20">
                                <div className="flex justify-between items-center mb-4 px-2">
                                    <div>
                                        <p className="text-xs font-bold text-gray-400">المقاعد المحددة</p>
                                        <p className="font-black text-xl text-primary">{selectedSeats.length} <span className="text-sm text-gray-400">مقعد</span></p>
                                    </div>
                                    <div className="text-left">
                                        <p className="text-xs font-bold text-gray-400">الإجمالي</p>
                                        <p className="font-black text-xl text-gray-900">{(selectedSeats.length * selectedTrip.price).toLocaleString()} <span className="text-sm text-gray-400">ج.س</span></p>
                                    </div>
                                </div>
                                <Button
                                    onClick={() => setShowConfirm(true)}
                                    disabled={selectedSeats.length === 0}
                                    className="w-full py-4 text-lg shadow-xl shadow-purple-200"
                                >
                                    متابعة للحجز
                                </Button>
                            </div>

                            {/* Booking Details Modal */}
                            <PortalModal
                                isOpen={showConfirm}
                                onClose={() => setShowConfirm(false)}
                                title="تأكيد الحجز"
                            >
                                <div className="space-y-6">
                                    <div className="bg-purple-50 p-4 rounded-2xl border border-purple-100 flex items-center gap-3">
                                        <div className="p-2 bg-white rounded-full text-primary shadow-sm">
                                            <Bus size={20} />
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-purple-400">تفاصيل الرحلة</p>
                                            <p className="font-black text-gray-900 text-sm">{selectedTrip.origin} إلى {selectedTrip.destination}</p>
                                        </div>
                                    </div>

                                    <Input
                                        label="اسم المسافر"
                                        value={passengerName}
                                        onChange={e => setPassengerName(e.target.value)}
                                        placeholder="الاسم الثلاثي"
                                        icon={<User size={18} />}
                                        autoFocus
                                    />

                                    <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-3">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-500 font-bold">المقاعد ({selectedSeats.length})</span>
                                            <span className="font-black text-gray-900 dir-ltr">{selectedSeats.join(', ')}</span>
                                        </div>
                                        <div className="border-t border-dashed border-gray-200 my-2"></div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-gray-900 font-black">المبلغ المطلوب</span>
                                            <span className="text-xl font-black text-primary">{(selectedSeats.length * selectedTrip.price).toLocaleString()} <span className="text-sm text-gray-400">ج.س</span></span>
                                        </div>
                                    </div>

                                    <Button
                                        onClick={handleCashBooking}
                                        loading={processing}
                                        disabled={!passengerName}
                                        className="w-full py-4 text-base shadow-xl shadow-emerald-200 bg-emerald-600 hover:bg-emerald-700 text-white"
                                    >
                                        <CheckCircle size={20} className="mr-2" />
                                        تأكيد والدفع نقداً
                                    </Button>
                                </div>
                            </PortalModal>
                        </PageContainer>
                    )}
                </StaggerContainer>
            )}
        </div>
    );
};
