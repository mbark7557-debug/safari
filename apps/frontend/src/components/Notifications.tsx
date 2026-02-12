import React, { useEffect, useState } from 'react';
import { X, Bell, Calendar, CreditCard, Info } from 'lucide-react';
import { Notification } from '../types';
import { notificationApi } from '../services/api';
import { EmptyState } from './Common';
import { useLanguage } from '../i18n';
import { useTheme } from '../contexts/ThemeContext';

interface NotificationsProps {
    isOpen: boolean;
    onClose: () => void;
    userId: string;
}

export const Notifications: React.FC<NotificationsProps> = ({ isOpen, onClose, userId }) => {
    const { t } = useLanguage();
    const { isDark } = useTheme();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const data = await notificationApi.list();
            setNotifications(data);
        } catch (error) {
            console.error("Failed to fetch notifications", error);
        } finally {
            setLoading(false);
        }
    };

    // Real-time listener for new notifications
    useEffect(() => {
        const handleNewNotification = () => {
            console.log('🔔 New notification received! Refreshing list...');
            fetchNotifications();
        };

        // Listen for internal event
        import('../utils/events').then(({ events }) => {
            events.on('new_notification', handleNewNotification);
        });

        // Also initial fetch
        if (isOpen) {
            fetchNotifications();
            notificationApi.markRead().catch(console.error);
        }

        return () => {
            import('../utils/events').then(({ events }) => {
                events.off('new_notification', handleNewNotification);
            });
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const getIcon = (type: string) => {
        switch (type) {
            case 'booking': return <Calendar size={20} className="text-primary" />;
            case 'system': return <CreditCard size={20} className="text-emerald-500" />;
            case 'promo': return <Info size={20} className="text-orange-500" />;
            default: return <Info size={20} className={isDark ? 'text-gray-400' : 'text-gray-500'} />;
        }
    }

    return (
        <div className="fixed inset-0 z-[var(--z-modal)] flex justify-end">
            <div className="absolute inset-0 bg-black/20 backdrop-blur-sm transition-opacity" onClick={onClose}></div>

            <div className={`w-full max-w-sm h-full shadow-2xl relative z-10 animate-slide-left flex flex-col ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
                <div className={`p-5 border-b flex justify-between items-center backdrop-blur-md sticky top-0 z-20 ${isDark ? 'border-slate-700 bg-slate-800/80' : 'border-gray-100 bg-white/80'}`}>
                    <h2 className={`text-xl font-black flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <Bell size={24} className="text-primary" />
                        {t('notifications.title')}
                    </h2>
                    <button onClick={onClose} className={`p-2 rounded-full ${isDark ? 'bg-slate-700 hover:bg-slate-600' : 'bg-gray-100 hover:bg-gray-200'}`}>
                        <X size={20} className={isDark ? 'text-gray-300' : ''} />
                    </button>
                </div>

                <div className={`flex-1 overflow-y-auto hide-scrollbar p-4 space-y-3 ${isDark ? 'bg-slate-900' : 'bg-gray-50'}`}>
                    {loading && notifications.length === 0 ? (
                        <div className="flex justify-center py-10"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div></div>
                    ) : notifications.length === 0 ? (
                        <div className="h-full flex flex-col justify-center">
                            <EmptyState
                                icon={<Bell size={48} />}
                                title={t('notifications.noNotifications')}
                                description={t('notifications.description')}
                            />
                        </div>
                    ) : (
                        notifications.map(note => (
                            <div key={note.id} className={`p-4 rounded-2xl border shadow-sm transition-all ${note.read
                                ? (isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-100')
                                : (isDark ? 'bg-purple-900/30 border-purple-700/50' : 'bg-purple-50/50 border-gray-100')
                                }`}>
                                <div className="flex items-start gap-3">
                                    <div className={`p-2 rounded-xl shrink-0 ${note.read ? (isDark ? 'bg-slate-700' : 'bg-gray-100') : (isDark ? 'bg-slate-800 shadow-sm' : 'bg-white shadow-sm')}`}>
                                        {getIcon(note.type)}
                                    </div>
                                    <div>
                                        <h4 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{note.title}</h4>
                                        <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{note.message}</p>
                                        <span className={`text-[10px] mt-2 block font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{new Date(note.date).toLocaleString('ar-EG')}</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};
