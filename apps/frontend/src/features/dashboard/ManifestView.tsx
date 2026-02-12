import React, { useState, useEffect } from 'react';
import { List, Printer } from 'lucide-react';
import { StorageService } from '../../services/storage';
import { Trip, Reservation } from '../../types';
import { Button, Select } from '../../components/Common';
import { StaggerContainer, FadeInItem } from '../../components/ui/Motion';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

export const ManifestView: React.FC<{ agencyId: string }> = ({ agencyId }) => {
    const [trips, setTrips] = useState<Trip[]>([]);
    const [selectedTripId, setSelectedTripId] = useState('');
    const [manifest, setManifest] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState(false);
    const { t } = useLanguage();
    const { isDark } = useTheme();

    useEffect(() => {
        StorageService.getAgencyTrips(agencyId).then(setTrips);
    }, [agencyId]);

    const handleGenerate = async () => {
        if (!selectedTripId) return;
        setLoading(true);
        const data = await StorageService.getManifest(selectedTripId);
        setManifest(data);
        setLoading(false);
    }

    const handlePrint = () => {
        window.print();
    }

    return (
        <StaggerContainer className="max-w-4xl mx-auto">
            <FadeInItem className={`glass-panel p-8 rounded-[40px] shadow-sm mb-8 border print:hidden ${isDark ? 'bg-slate-800 border-slate-700 shadow-slate-900/30' : 'bg-white/80 border-white/60'}`}>
                <h3 className={`font-black mb-8 text-2xl flex items-center gap-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    <div className={`p-3 rounded-2xl text-primary ${isDark ? 'bg-purple-900/30' : 'bg-purple-100'}`}><List size={24} /></div>
                    {t('manifestView.title')}
                </h3>
                <div className="flex flex-col sm:flex-row gap-4 mb-2">
                    <div className="flex-1">
                        <Select label={t('manifestView.selectTrip')} value={selectedTripId} onChange={e => setSelectedTripId(e.target.value)}>
                            <option value="">{t('manifestView.selectTripPlaceholder')}</option>
                            {trips.map(t => (
                                <option key={t.trip_id} value={t.trip_id}>
                                    {t.origin} - {t.destination} ({new Date(t.departure_time).toLocaleDateString()})
                                </option>
                            ))}
                        </Select>
                    </div>
                    <div className="flex items-end">
                        <Button onClick={handleGenerate} loading={loading} disabled={!selectedTripId} className={`h-[52px] px-8 shadow-lg w-full sm:w-auto ${isDark ? 'shadow-primary/20' : 'shadow-purple-200'}`}>{t('manifestView.showManifest')}</Button>
                    </div>
                </div>
            </FadeInItem>

            {manifest.length > 0 && (
                <FadeInItem className={`p-8 rounded-[32px] shadow-xl print:shadow-none print:p-0 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                    <div className={`flex justify-between items-start mb-8 border-b pb-6 ${isDark ? 'border-slate-700' : 'border-gray-100'}`}>
                        <div>
                            <h2 className={`text-2xl font-black mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('manifestView.passengerList')}</h2>
                            <p className={`font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('manifestView.printDate')}: {new Date().toLocaleDateString('ar-EG')}</p>
                        </div>
                        <Button onClick={handlePrint} variant="outline" className="print:hidden flex items-center gap-2">
                            <Printer size={18} /> {t('manifestView.print')}
                        </Button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-right">
                            <thead>
                                <tr className={`text-sm ${isDark ? 'bg-slate-900/50 text-gray-300' : 'bg-gray-50 text-gray-600'}`}>
                                    <th className="p-4 rounded-r-xl font-black">#</th>
                                    <th className="p-4 font-black">{t('manifestView.passengerName')}</th>
                                    <th className="p-4 font-black">{t('manifestView.seatNumber')}</th>
                                    <th className="p-4 font-black">{t('manifestView.ticketNumber')}</th>
                                    <th className="p-4 font-black">{t('manifestView.status')}</th>
                                    <th className="p-4 rounded-l-xl font-black">{t('manifestView.notes')}</th>
                                </tr>
                            </thead>
                            <tbody className={isDark ? 'text-gray-200' : 'text-gray-800'}>
                                {manifest.map((res, i) => (
                                    <tr key={res.reservation_id} className={`border-b transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-700/50' : 'border-gray-50 hover:bg-gray-50/50'}`}>
                                        <td className="p-4 font-bold">{i + 1}</td>
                                        <td className="p-4 font-bold">{res.passenger_name}</td>
                                        <td className="p-4 font-black text-primary">
                                            {res.seats.map(s => (typeof s === 'object' ? (s as any).seatNumber || (s as any).number || JSON.stringify(s) : s)).join(', ')}
                                        </td>
                                        <td className="p-4 font-mono text-xs text-gray-500">{res.reservation_id}</td>
                                        <td className="p-4">
                                            <span className={`text-xs font-bold px-2 py-1 rounded-lg ${isDark ? 'bg-green-900/30 text-green-400' : 'bg-green-100 text-green-700'}`}>{t('manifestView.confirmed')}</span>
                                        </td>
                                        <td className="p-4"></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className={`mt-8 pt-8 border-t flex justify-between text-sm font-bold ${isDark ? 'border-slate-700 text-gray-400' : 'border-gray-100 text-gray-500'}`}>
                        <span>{t('manifestView.driverSignature')}</span>
                        <span>{t('manifestView.managerSignature')}</span>
                    </div>
                </FadeInItem>
            )}
        </StaggerContainer>
    );
}
