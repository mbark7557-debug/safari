import React, { useState, useEffect } from 'react';
import { StorageService } from '../../services/storage';
import { FilterOptions, Agency } from '../../types';
import { Button } from '../../components/Common';
import { PortalModal } from '../../layouts/PortalModal';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

export const FilterModal: React.FC<{ isOpen: boolean, onClose: () => void, onApply: (opts: FilterOptions) => void }> = ({ isOpen, onClose, onApply }) => {
    const [sort, setSort] = useState<FilterOptions['sort']>('time_asc');
    const [agency, setAgency] = useState<string>('');
    const [agencies, setAgencies] = useState<Agency[]>([]);
    const { t } = useLanguage();
    const { isDark } = useTheme();

    useEffect(() => {
        if (isOpen) {
            StorageService.getAgencies().then(setAgencies).catch(console.error);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <PortalModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('filter.title')}
        >
            <div className="space-y-6">
                <div>
                    <label className={`text-sm font-bold mb-3 block ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('filter.sortBy')}</label>
                    <div className="grid grid-cols-2 gap-3">
                        <button onClick={() => setSort('price_asc')} className={`p-4 rounded-2xl text-xs font-bold border transition-all ${sort === 'price_asc' ? 'bg-primary text-white border-primary shadow-lg shadow-purple-200' : isDark ? 'bg-slate-800 border-slate-700 text-gray-300 hover:bg-slate-700' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'}`}>{t('filter.cheapest')}</button>
                        <button onClick={() => setSort('time_asc')} className={`p-4 rounded-2xl text-xs font-bold border transition-all ${sort === 'time_asc' ? 'bg-primary text-white border-primary shadow-lg shadow-purple-200' : isDark ? 'bg-slate-800 border-slate-700 text-gray-300 hover:bg-slate-700' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'}`}>{t('filter.earliest')}</button>
                    </div>
                </div>

                <div>
                    <label className={`text-sm font-bold mb-3 block ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('filter.agency')}</label>
                    <select value={agency} onChange={e => setAgency(e.target.value)} className={`w-full p-4 rounded-2xl border text-sm font-bold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all appearance-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200'}`}>
                        <option value="">{t('filter.allAgencies')}</option>
                        {agencies.map(a => <option key={a.agency_id} value={a.agency_id}>{a.name}</option>)}
                    </select>
                </div>

                <Button onClick={() => { onApply({ sort, agency }); onClose(); }} className="py-4 text-sm shadow-lg shadow-purple-200">{t('filter.apply')}</Button>
            </div>
        </PortalModal>
    );
}
