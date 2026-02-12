import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { Camera, Shield, User, Wallet, Bell, HelpCircle, LogOut, Mail, Phone, Key, Lock, ChevronLeft, CreditCard, Moon, Sun, Globe, Settings, Edit2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../i18n';
import { walletApi, authApi, userApi, API_BASE_URL } from '../services/api';
import { formatMoney } from '../utils/formatMoney';
import { PageTransition } from '../components/ui/Motion';
import { Input, Button, StickyHeader } from '../components/Common';
import { PageContainer } from '../layouts/PageContainer';
import { PortalModal } from '../layouts/PortalModal';


const MenuItem: React.FC<{ icon: React.ReactNode, label: string, desc?: string, onClick: () => void }> = ({ icon, label, desc, onClick }) => (
    <button onClick={onClick} className="w-full p-4 flex items-center justify-between group hover:bg-gray-50 dark:hover:bg-slate-700/50 rounded-2xl transition-all">
        <div className="flex items-center gap-4">
            <div className="p-3 bg-gray-100 dark:bg-slate-700 rounded-2xl text-gray-500 dark:text-gray-400 group-hover:text-primary group-hover:bg-purple-50 dark:group-hover:bg-purple-900/30 transition-colors shadow-sm group-hover:shadow-purple-100 dark:group-hover:shadow-purple-900/20 group-hover:scale-110 duration-300">{icon}</div>
            <div className="text-right">
                <span className="block text-sm font-bold text-gray-700 dark:text-gray-200 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">{label}</span>
                {desc && <span className="block text-[10px] text-gray-400 dark:text-gray-500 font-medium mt-0.5 group-hover:text-gray-500 dark:group-hover:text-gray-400 transition-colors">{desc}</span>}
            </div>
        </div>
        <ChevronLeft size={18} className="text-gray-300 dark:text-gray-600 group-hover:text-primary group-hover:-translate-x-1 transition-all rtl:rotate-0" />
    </button>
);

export const ProfileView: React.FC = () => {
    const { user, refreshUser, logout, updateUser, isLoading } = useAuth();
    const currentUser = user;
    const { showToast } = useToast();
    const [searchParams, setSearchParams] = useSearchParams();
    const { isDark, toggleTheme } = useTheme();
    const { language: currentLang, setLanguage, t } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();

    // URL-driven state
    const activeModal = searchParams.get('modal') as 'wallet' | 'privacy' | 'edit_profile' | 'notifications' | 'help' | 'settings' | null;

    const setActiveModal = (modal: string | null) => {
        setSearchParams(prev => {
            const newParams = new URLSearchParams(prev);
            if (modal) newParams.set('modal', modal);
            else newParams.delete('modal');
            return newParams;
        });
    };

    // Internal state
    const [walletBalance, setWalletBalance] = useState(0);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [topUpAmount, setTopUpAmount] = useState('');
    const [topUpLoading, setTopUpLoading] = useState(false);
    const [loadingTransactions, setLoadingTransactions] = useState(false);

    // Edit Profile State
    const [editForm, setEditForm] = useState({ fullName: '', email: '', phone: '' });
    const [editErrors, setEditErrors] = useState<any>({ fullName: '', email: '', phone: '' });
    const [editLoading, setEditLoading] = useState(false);

    // Password Change State
    const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [passwordErrors, setPasswordErrors] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [passwordLoading, setPasswordLoading] = useState(false);

    // Profile Picture Upload State
    const [uploadingImage, setUploadingImage] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (currentUser) {
            setEditForm({
                fullName: currentUser.full_name || '',
                email: currentUser.email || '',
                phone: currentUser.phone || '',
            });
            setWalletBalance(currentUser.wallet_balance || 0);
        }
    }, [currentUser]);

    useEffect(() => {
        if (activeModal === 'wallet' && currentUser) {
            setLoadingTransactions(true);
            walletApi.summary().then(summary => {
                setWalletBalance(summary.walletBalance);
                setTransactions(summary.transactions.map((tx: any) => ({
                    id: tx.id,
                    user_id: tx.userId,
                    amount: tx.amount,
                    type: tx.type?.toLowerCase?.() === 'credit' ? 'credit' : 'debit',
                    description: tx.description,
                    date: tx.createdAt,
                })));
            }).catch(() => { }).finally(() => setLoadingTransactions(false));
        }
    }, [activeModal, currentUser]);

    // Cleanup effect for query params action
    useEffect(() => {
        const action = searchParams.get('action');
        if (action === 'edit-profile') setActiveModal('edit_profile');
        if (action === 'wallet') setActiveModal('wallet');
    }, [searchParams]);

    if (!currentUser) {
        return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div></div>;
    }

    // 🔒 تحديد نوع المستخدم - المحفظة للمسافرين فقط
    const isPassenger = currentUser.role === 'passenger';

    const validateEditProfile = () => {
        const errors = { fullName: '', email: '', phone: '' };
        let isValid = true;

        if (editForm.fullName.length < 3) {
            errors.fullName = t('validation.nameLength');
            isValid = false;
        } else if (!/^[\u0600-\u06FFa-zA-Z\s]+$/.test(editForm.fullName)) {
            errors.fullName = t('validation.nameChars');
            isValid = false;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email)) {
            errors.email = t('validation.emailInvalid');
            isValid = false;
        }

        if (editForm.phone && !/^0[19]\d{8}$/.test(editForm.phone)) {
            // Optional check depending on reqs, allowing empty phone if optional
            errors.phone = t('validation.phoneInvalid');
            isValid = false;
        }

        setEditErrors(errors);
        return isValid;
    };

    const handleSaveProfile = async () => {
        if (!validateEditProfile()) return;

        setEditLoading(true);
        try {
            const updatedUser = await userApi.updateProfile({
                fullName: editForm.fullName,
                email: editForm.email,
                phone: editForm.phone
            });
            updateUser(updatedUser);
            showToast(t('validation.updateSuccess'), 'success');
            setActiveModal(null);
        } catch (e: any) {
            showToast(e.message || t('validation.updateFailed'), 'error');
        } finally {
            setEditLoading(false);
        }
    };

    const validatePasswordChange = () => {
        const errors = { currentPassword: '', newPassword: '', confirmPassword: '' };
        let isValid = true;

        if (!passwordForm.currentPassword) {
            errors.currentPassword = t('validation.passwordRequired');
            isValid = false;
        }

        if (passwordForm.newPassword.length < 6) {
            errors.newPassword = t('validation.passwordLength');
            isValid = false;
        }

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            errors.confirmPassword = t('validation.passwordMismatch');
            isValid = false;
        }

        setPasswordErrors(errors);
        return isValid;
    };

    const handleChangePassword = async () => {
        if (!validatePasswordChange()) return;

        setPasswordLoading(true);
        try {
            await authApi.changePassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword
            });
            showToast(t('security.success'), 'success');
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setActiveModal(null);
        } catch (e: any) {
            showToast(e.message || t('security.failed'), 'error');
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleTopUp = async () => {
        const amount = parseInt(topUpAmount);
        if (isNaN(amount) || amount <= 0) {
            showToast(t('wallet.invalidAmount'), 'error');
            return;
        }

        setTopUpLoading(true);
        try {
            await walletApi.topUp(amount, 'Top up');
            const summary = await walletApi.summary();
            setWalletBalance(summary.walletBalance);
            setTransactions(summary.transactions.map((tx: any) => ({
                id: tx.id,
                user_id: tx.userId,
                amount: tx.amount,
                type: tx.type?.toLowerCase?.() === 'credit' ? 'credit' : 'debit',
                description: tx.description,
                date: tx.createdAt,
            })));
            await refreshUser();
            showToast(t('wallet.success'), 'success');
            setTopUpAmount('');
            setActiveModal(null);
        } catch (e) {
            showToast(t('wallet.failed'), 'error');
        } finally {
            setTopUpLoading(false);
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validation
        if (file.size > 2 * 1024 * 1024) {
            showToast('Image size must be less than 2MB', 'error');
            return;
        }
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            showToast('Only JPEG, PNG and WebP images are allowed', 'error');
            return;
        }

        setUploadingImage(true);
        try {
            const response = await userApi.uploadProfilePicture(file);
            updateUser({ ...currentUser!, profile_picture: response.profilePicture });
            showToast('Profile picture updated successfully', 'success');
        } catch (err: any) {
            console.error(err);
            showToast(err.message || 'Failed to upload image', 'error');
        } finally {
            setUploadingImage(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    return (
        <PageContainer className={isDark ? 'bg-slate-950' : 'bg-gray-50'} noPadding withStickyHeader withBottomNav>
            <PageTransition className="px-6">
                <StickyHeader className="mb-6">
                    <div className="flex items-center justify-between">
                        <h1 className={`text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('profile.title')}</h1>
                        <button onClick={logout} className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm border transition-colors ${isDark ? 'bg-slate-800 text-gray-400 border-slate-700 hover:text-red-400' : 'bg-white text-gray-500 border-gray-100 hover:text-red-500'}`} title={t('profile.logout')}>
                            <LogOut size={20} className="rtl:rotate-180" />
                        </button>
                    </div>
                </StickyHeader>

                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                />

                <div className="max-w-lg mx-auto space-y-8">
                    {/* Header Profile Card */}
                    <div className={`rounded-[40px] p-8 shadow-xl relative overflow-hidden group ${isDark ? 'bg-slate-800 shadow-slate-900/50' : 'bg-white shadow-purple-100/50'}`}>
                        <div className={`absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-purple-600 to-primary transition-opacity ${isDark ? 'opacity-20 group-hover:opacity-25' : 'opacity-10 group-hover:opacity-15'}`}></div>
                        <div className="relative z-10 flex flex-col items-center">
                            <div className="relative mb-4">
                                <div className={`w-28 h-28 rounded-full p-1 shadow-2xl ring-4 ${isDark ? 'bg-gradient-to-br from-purple-900 to-slate-800 shadow-purple-900/50 ring-slate-700' : 'bg-gradient-to-br from-purple-100 to-white shadow-purple-200 ring-white'}`}>
                                    <div className="w-full h-full rounded-full bg-gray-200 overflow-hidden relative">
                                        {currentUser.profile_picture ? (
                                            <img
                                                src={currentUser.profile_picture.startsWith('http') ? currentUser.profile_picture : `${API_BASE_URL.replace('/api', '')}${currentUser.profile_picture}`}
                                                alt={currentUser.full_name}
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.full_name || 'U')}&background=8b5cf6&color=fff`;
                                                }}
                                            />
                                        ) : (
                                            <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.full_name || 'U')}&background=8b5cf6&color=fff`} alt="Profile" className="w-full h-full object-cover" />
                                        )}
                                        {/* Overlay for hover */}
                                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                                            <Camera className="text-white" size={24} />
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploadingImage}
                                    className={`absolute bottom-0 right-0 p-2 rounded-full shadow-lg transition-transform active:scale-95 ${isDark ? 'bg-green-500 text-white hover:bg-green-600' : 'bg-green-500 text-white hover:bg-green-600'}`}
                                >
                                    {uploadingImage ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Edit2 size={16} />}
                                </button>
                            </div>
                            <h2 className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>{currentUser.full_name}</h2>
                            <p className={`font-medium mb-6 dir-ltr ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{currentUser.phone}</p>

                            {isPassenger && (
                                <div className="grid grid-cols-2 gap-4 w-full">
                                    <div className={`rounded-2xl p-4 text-center border transition-colors cursor-pointer ${isDark ? 'bg-purple-900/30 border-purple-800/50 hover:bg-purple-900/50' : 'bg-purple-50/50 border-purple-100/50 hover:bg-purple-50'}`} onClick={() => setActiveModal('wallet')}>
                                        <p className={`text-xs font-bold mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('profile.wallet')}</p>
                                        <p className="text-xl font-black text-primary">{formatMoney(walletBalance, { showCurrency: true, locale: currentLang })}</p>
                                    </div>
                                    <div className={`rounded-2xl p-4 text-center border transition-colors ${isDark ? 'bg-orange-900/30 border-orange-800/50 hover:bg-orange-900/50' : 'bg-orange-50/50 border-orange-100/50 hover:bg-orange-50'}`}>
                                        <p className={`text-xs font-bold mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('profile.points')}</p>
                                        <p className="text-xl font-black text-orange-600">0</p>
                                    </div>
                                </div>
                            )}
                            {!isPassenger && (
                                <div className={`w-full rounded-2xl p-4 text-center border ${isDark ? 'bg-gray-700/30 border-gray-600/50' : 'bg-gray-50 border-gray-200'}`}>
                                    <p className={`text-sm font-bold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>حساب {currentUser.role === 'admin' ? 'مدير النظام' : currentUser.role === 'agency_manager' ? 'مدير الوكالة' : 'موظف'}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Menu Items */}
                    <div className="space-y-4">
                        <div className={`rounded-[32px] p-2 shadow-lg border ${isDark ? 'bg-slate-800 border-slate-700 shadow-slate-900/50' : 'bg-white border-gray-100 shadow-gray-100/50'}`}>
                            <MenuItem icon={<User size={20} />} label={t('profile.edit')} desc={t('profileDesc.editProfile')} onClick={() => setActiveModal('edit_profile')} />
                            {isPassenger && <MenuItem icon={<Wallet size={20} />} label={t('profile.manageWallet')} desc={t('profileDesc.wallet')} onClick={() => setActiveModal('wallet')} />}
                            <MenuItem icon={<Shield size={20} />} label={t('profile.security')} desc={t('profileDesc.security')} onClick={() => setActiveModal('privacy')} />
                        </div>

                        <div className={`rounded-[32px] p-2 shadow-lg border ${isDark ? 'bg-slate-800 border-slate-700 shadow-slate-900/50' : 'bg-white border-gray-100 shadow-gray-100/50'}`}>
                            <MenuItem icon={<Bell size={20} />} label={t('profile.notifications')} desc={t('profileDesc.notifications')} onClick={() => setActiveModal('notifications')} />
                            <MenuItem icon={<HelpCircle size={20} />} label={t('settings.about')} desc={t('common.contactUs')} onClick={() => setActiveModal('help')} />
                            <MenuItem icon={<Settings size={20} />} label={t('settings.language') + ' / ' + t('settings.darkMode')} desc={isDark ? t('settings.darkMode') : t('settings.lightMode')} onClick={() => setActiveModal('settings')} />
                        </div>

                        <button onClick={logout} className={`w-full p-4 rounded-[24px] font-black flex items-center justify-center gap-2 transition-all shadow-sm ${isDark ? 'bg-red-900/30 hover:bg-red-900/50 text-red-400 hover:shadow-red-900/30' : 'bg-red-50 hover:bg-red-100 text-red-600 hover:shadow-red-100'}`}>
                            <LogOut size={20} />
                            {t('profile.logout')}
                        </button>
                    </div>

                    {/* Edit Profile Modal */}
                    <PortalModal isOpen={activeModal === 'edit_profile'} onClose={() => setActiveModal(null)} title={t('profile.edit')}>
                        <div className="space-y-4">
                            <Input
                                label={t('auth.fullName')}
                                value={editForm.fullName}
                                onChange={e => setEditForm({ ...editForm, fullName: e.target.value })}
                                icon={<User size={18} />}
                                error={editErrors.fullName}
                                placeholder={t('auth.fullNamePlaceholder')}
                            />
                            <Input
                                label={t('auth.email')}
                                type="email"
                                value={editForm.email}
                                onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                                icon={<Mail size={18} />}
                                error={editErrors.email}
                                placeholder="example@domain.com"
                            />
                            <Input
                                label={t('auth.phone')}
                                type="tel"
                                value={editForm.phone}
                                onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                                icon={<Phone size={18} />}
                                error={editErrors.phone}
                                placeholder="0912345678"
                            />
                            <Button onClick={handleSaveProfile} loading={editLoading} className="w-full py-3 mt-4">{t('common.save')}</Button>
                        </div>
                    </PortalModal>

                    {/* Wallet Modal */}
                    <PortalModal isOpen={activeModal === 'wallet'} onClose={() => setActiveModal(null)} title={t('profile.wallet')}>
                        <div className="text-center mb-8">
                            <p className={`font-bold mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('wallet.currentBalance')}</p>
                            <h2 className={`text-4xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{formatMoney(walletBalance, { showCurrency: true, locale: currentLang })}</h2>
                        </div>

                        <div className={`rounded-2xl p-4 mb-6 ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                            <p className={`text-xs font-bold mb-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('wallet.quickTopup')}</p>
                            <div className="grid grid-cols-3 gap-2 mb-4">
                                {[1000, 5000, 10000].map(amount => (
                                    <button
                                        key={amount}
                                        onClick={() => setTopUpAmount(amount.toString())}
                                        className={`border py-2 rounded-xl text-sm font-bold transition-colors shadow-sm hover:border-primary hover:text-primary ${isDark ? 'bg-slate-800 border-slate-600 text-gray-300' : 'bg-white border-gray-200'}`}
                                    >
                                        {amount.toLocaleString()}
                                    </button>
                                ))}
                            </div>
                            <div className="flex gap-2">
                                <Input
                                    placeholder={t('wallet.otherAmount')}
                                    value={topUpAmount}
                                    onChange={e => setTopUpAmount(e.target.value)}
                                    type="number"
                                />
                                <Button onClick={handleTopUp} loading={topUpLoading} disabled={!topUpAmount}>{t('wallet.topUp')}</Button>
                            </div>
                        </div>

                        <div>
                            <p className={`text-xs font-bold mb-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('wallet.recentTransactions')}</p>
                            <div className="space-y-2 max-h-48 overflow-y-auto hide-scrollbar">
                                {transactions.length > 0 ? transactions.map(tx => (
                                    <div key={tx.id} className={`flex justify-between items-center p-3 rounded-xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-full ${tx.type === 'credit' ? (isDark ? 'bg-green-900/30 text-green-400' : 'bg-green-100 text-green-600') : (isDark ? 'bg-red-900/30 text-red-400' : 'bg-red-100 text-red-600')}`}>
                                                {tx.type === 'credit' ? <Wallet size={14} /> : <CreditCard size={14} />}
                                            </div>
                                            <div>
                                                <p className={`text-xs font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{tx.description}</p>
                                                <p className="text-[10px] text-gray-400">{new Date(tx.date).toLocaleDateString(currentLang === 'ar' ? 'ar-EG' : 'en-US')}</p>
                                            </div>
                                        </div>
                                        <span className={`text-sm font-black ${tx.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                                            {tx.type === 'credit' ? '+' : '-'}{tx.amount.toLocaleString()}
                                        </span>
                                    </div>
                                )) : (
                                    <p className="text-center text-gray-400 text-sm py-4">{t('wallet.noTransactions')}</p>
                                )}
                            </div>
                        </div>
                    </PortalModal>

                    {/* Privacy Modal */}
                    <PortalModal isOpen={activeModal === 'privacy'} onClose={() => setActiveModal(null)} title={t('security.title')}>
                        <div className="space-y-4">
                            <div className={`p-4 rounded-2xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                <h4 className={`font-bold mb-4 flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    <Key size={18} className="text-primary" />
                                    {t('security.changePassword')}
                                </h4>
                                <div className="space-y-3">
                                    <Input
                                        type="password"
                                        placeholder={t('security.currentPassword')}
                                        value={passwordForm.currentPassword}
                                        onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                                        error={passwordErrors.currentPassword}
                                    />
                                    <Input
                                        type="password"
                                        placeholder={t('security.newPassword')}
                                        value={passwordForm.newPassword}
                                        onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                                        error={passwordErrors.newPassword}
                                    />
                                    <Input
                                        type="password"
                                        placeholder={t('security.confirmPassword')}
                                        value={passwordForm.confirmPassword}
                                        onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                                        error={passwordErrors.confirmPassword}
                                    />
                                    <Button onClick={handleChangePassword} loading={passwordLoading} className="w-full">{t('security.updatePassword')}</Button>
                                </div>
                            </div>

                            <div className={`p-4 rounded-2xl flex items-center justify-between ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-full shadow-sm ${isDark ? 'bg-slate-600 text-gray-300' : 'bg-white text-gray-600'}`}><Lock size={18} /></div>
                                    <span className={`font-bold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{t('security.2fa')}</span>
                                </div>
                                <div className="w-10 h-5 bg-gray-300 rounded-full relative"><div className="absolute left-1 top-1 w-3 h-3 bg-white rounded-full shadow-sm"></div></div>
                            </div>
                        </div>
                    </PortalModal>

                    {/* Notifications Modal */}
                    <PortalModal isOpen={activeModal === 'notifications'} onClose={() => setActiveModal(null)} title={t('notifications.title')}>
                        <div className="space-y-4">
                            <div className={`flex items-center justify-between p-4 rounded-2xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                <div>
                                    <h4 className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('notifications.app')}</h4>
                                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('notifications.appDesc')}</p>
                                </div>
                                <div className="w-12 h-6 bg-primary rounded-full relative cursor-pointer"><div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm"></div></div>
                            </div>
                            <div className={`flex items-center justify-between p-4 rounded-2xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                <div>
                                    <h4 className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('notifications.email')}</h4>
                                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('notifications.emailDesc')}</p>
                                </div>
                                <div className="w-12 h-6 bg-gray-200 rounded-full relative cursor-pointer"><div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm"></div></div>
                            </div>
                            <div className={`flex items-center justify-between p-4 rounded-2xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                <div>
                                    <h4 className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('notifications.offers')}</h4>
                                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('notifications.offersDesc')}</p>
                                </div>
                                <div className="w-12 h-6 bg-primary rounded-full relative cursor-pointer"><div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm"></div></div>
                            </div>
                            <Button onClick={() => { showToast(t('notifications.saved'), 'success'); setActiveModal(null); }} className="w-full">{t('notifications.save')}</Button>
                        </div>
                    </PortalModal>

                    {/* Help Modal */}
                    <PortalModal isOpen={activeModal === 'help'} onClose={() => setActiveModal(null)} title={t('help.title')}>
                        <div className="space-y-6 text-center">
                            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-purple-900/40' : 'bg-purple-50'}`}>
                                <HelpCircle size={40} className="text-primary" />
                            </div>
                            <div>
                                <h3 className={`font-black text-xl mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('help.how')}</h3>
                                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{t('help.desc')}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <a href="tel:1234" className={`p-4 rounded-2xl transition-colors flex flex-col items-center gap-2 ${isDark ? 'bg-slate-700/50 hover:bg-slate-700' : 'bg-gray-50 hover:bg-gray-100'}`}>
                                    <Phone size={24} className={isDark ? 'text-gray-300' : 'text-gray-700'} />
                                    <span className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('help.call')}</span>
                                </a>
                                <a href="mailto:support@safark.com" className={`p-4 rounded-2xl transition-colors flex flex-col items-center gap-2 ${isDark ? 'bg-slate-700/50 hover:bg-slate-700' : 'bg-gray-50 hover:bg-gray-100'}`}>
                                    <Mail size={24} className={isDark ? 'text-gray-300' : 'text-gray-700'} />
                                    <span className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('help.email')}</span>
                                </a>
                            </div>

                            <div className={`p-4 rounded-2xl text-right ${isDark ? 'bg-blue-900/30' : 'bg-blue-50'}`}>
                                <h4 className={`font-bold mb-2 text-sm ${isDark ? 'text-blue-400' : 'text-blue-900'}`}>{t('help.faq')}</h4>
                                <ul className={`space-y-2 text-xs font-medium list-disc list-inside ${isDark ? 'text-blue-400' : 'text-blue-800'}`}>
                                    <li>{t('help.cancelBooking')}</li>
                                    <li>{t('help.paymentMethods')}</li>
                                    <li>{t('help.topUpWallet')}</li>
                                </ul>
                            </div>
                        </div>
                    </PortalModal>

                    {/* Settings Modal - Theme & Language */}
                    <PortalModal isOpen={activeModal === 'settings'} onClose={() => setActiveModal(null)} title={t('nav.settings')}>
                        <div className="space-y-4">
                            {/* Language Toggle */}
                            <div className={`flex items-center justify-between p-4 rounded-2xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-full shadow-sm ${isDark ? 'bg-slate-600 text-gray-300' : 'bg-white text-gray-600'}`}><Globe size={18} /></div>
                                    <div>
                                        <h4 className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('settings.language')}</h4>
                                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{currentLang === 'ar' ? 'العربية' : 'English'}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setLanguage(currentLang === 'ar' ? 'en' : 'ar')}
                                    className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-bold hover:bg-purple-700 transition-colors"
                                >
                                    {currentLang === 'ar' ? 'English' : 'العربية'}
                                </button>
                            </div>

                            {/* Theme Toggle */}
                            <div className={`flex items-center justify-between p-4 rounded-2xl ${isDark ? 'bg-slate-700/50' : 'bg-gray-50'}`}>
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-full shadow-sm ${isDark ? 'bg-slate-600 text-gray-300' : 'bg-white text-gray-600'}`}>
                                        {isDark ? <Moon size={18} /> : <Sun size={18} />}
                                    </div>
                                    <div>
                                        <h4 className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{t('settings.darkMode')}</h4>
                                        <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{isDark ? t('settings.darkMode') : t('settings.lightMode')}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={toggleTheme}
                                    className={`w-14 h-7 rounded-full relative transition-colors ${isDark ? 'bg-primary' : 'bg-gray-300'}`}
                                >
                                    <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${isDark ? 'left-8' : 'left-1'}`}>
                                        {isDark ? <Moon size={12} className="m-1 text-primary" /> : <Sun size={12} className="m-1 text-yellow-500" />}
                                    </div>
                                </button>
                            </div>

                            <Button onClick={() => { showToast(t('common.saved'), 'success'); setActiveModal(null); }} className="w-full">{t('common.save')}</Button>
                        </div>
                    </PortalModal>
                </div>
            </PageTransition>
        </PageContainer>
    );
};
