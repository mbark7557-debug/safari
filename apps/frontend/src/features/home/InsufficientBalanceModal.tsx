import React from 'react';
import { AlertCircle, Wallet } from 'lucide-react';
import { Button } from '../../components/Common';
import { PortalModal } from '../../layouts/PortalModal';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

export const InsufficientBalanceModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    required: number;
    balance: number;
    onGoToWallet: () => void;
}> = ({ isOpen, onClose, required, balance, onGoToWallet }) => {
    const { t } = useLanguage();
    const { isDark } = useTheme();
    if (!isOpen) return null;
    const deficit = required - balance;

    return (
        <PortalModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('insufficientBalance.title')}
        >
            <div className="text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner ${isDark ? 'bg-red-900/30' : 'bg-red-50'}`}>
                    <AlertCircle size={32} className="text-red-500" />
                </div>
                <p className={`text-sm font-bold mb-6 leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {t('insufficientBalance.message')}
                </p>

                <div className={`rounded-2xl p-4 mb-6 border space-y-3 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-gray-50 border-gray-100'}`}>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-400 font-bold">{t('insufficientBalance.required')}</span>
                        <span className={`font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{required.toLocaleString()} {t('currency.sdgShort')}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-400 font-bold">{t('insufficientBalance.available')}</span>
                        <span className="font-black text-red-500">{balance.toLocaleString()} {t('currency.sdgShort')}</span>
                    </div>
                    <div className={`h-px my-2 ${isDark ? 'bg-slate-700' : 'bg-gray-200'}`}></div>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-400 font-bold">{t('insufficientBalance.shortage')}</span>
                        <span className="font-black text-primary">{deficit.toLocaleString()} {t('currency.sdgShort')}</span>
                    </div>
                </div>

                <div className="space-y-3">
                    <Button onClick={onGoToWallet} className="w-full py-3.5 shadow-lg shadow-purple-200">
                        <Wallet size={18} className="mr-2" />
                        {t('insufficientBalance.topUpWallet')}
                    </Button>
                    <button onClick={onClose} className="w-full py-3 text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors">
                        {t('common.cancel')}
                    </button>
                </div>
            </div>
        </PortalModal>
    );
};
