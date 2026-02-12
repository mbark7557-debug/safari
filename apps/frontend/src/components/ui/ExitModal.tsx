import React from 'react';
import { LogOut } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { useLanguage } from '../../i18n';
import { useTheme } from '../../contexts/ThemeContext';

export const ExitModal: React.FC<{ isOpen: boolean; onClose: () => void; onConfirm: () => void }> = ({ isOpen, onClose, onConfirm }) => {
    const { t } = useLanguage();
    const { isDark } = useTheme();

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={t('exit.confirmExit')}>
            <div className="text-center">
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse-slow ${isDark ? 'bg-red-900/30' : 'bg-red-50'}`}>
                    <LogOut size={32} className="text-red-500 rtl:rotate-180" />
                </div>
                <h3 className={`text-xl font-black mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('exit.wantToLeave')}</h3>
                <p className={`font-medium mb-8 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('exit.confirmMessage')}</p>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={onClose} className="flex-1 py-3">{t('common.cancel')}</Button>
                    <Button onClick={onConfirm} className="flex-1 py-3 bg-red-500 hover:bg-red-600 shadow-red-200 text-white">{t('exit.exitButton')}</Button>
                </div>
            </div>
        </Modal>
    );
};
