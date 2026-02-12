import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, KeyRound, Phone, Lock, User as UserIcon, ArrowRight, Globe, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../i18n';
import { Input, Button } from '../../components/Common';
import { StorageService } from '../../services/storage';
import { PageContainer } from '../../layouts/PageContainer';

export const AuthView: React.FC = () => {
    const { login, register } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();

    // Auth Form State
    const [view, setView] = useState<'login' | 'register' | 'forgot'>('login');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [authLoading, setAuthLoading] = useState(false);

    // Forgot Password State
    const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
    const [resetPhone, setResetPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');

    // Form Error State
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});

    const clearErrors = () => setFormErrors({});

    const handleAuth = async () => {
        setAuthLoading(true);
        clearErrors();
        const errors: Record<string, string> = {};

        try {
            if (view === 'login') {
                if (!username) errors.username = t('auth.usernameRequired');
                if (!password) errors.password = t('auth.passwordRequired');

                if (Object.keys(errors).length > 0) {
                    setFormErrors(errors);
                    throw new Error(t('auth.checkInputs'));
                }

                const loggedInUser = await login(username, password);
                showToast(t('toastMessages.loginSuccess'), 'success');

                if (['admin', 'agency_manager', 'employee'].includes(loggedInUser.role)) {
                    navigate('/app/dashboard');
                } else {
                    navigate('/app/home');
                }
            } else if (view === 'register') {
                // Register Logic
                if (!fullName) errors.fullName = t('auth.fullNameRequired');
                else if (!/^[\u0600-\u06FFa-zA-Z\s]+$/.test(fullName)) errors.fullName = t('auth.nameLettersOnly');

                if (!phone) errors.phone = t('auth.phoneRequired');
                else if (!/^0[19]\d{8}$/.test(phone)) errors.phone = t('auth.invalidPhone');

                if (!username) errors.username = t('auth.usernameRequired');
                else if (!/^[a-zA-Z0-9_]+$/.test(username)) errors.username = t('auth.usernameAlphanumeric');

                if (!password) errors.password = t('auth.passwordRequired');
                else if (password.length < 6) errors.password = t('validation.passwordMinLength');

                if (confirmPassword !== password) errors.confirmPassword = t('auth.passwordConfirmMismatch');

                if (Object.keys(errors).length > 0) {
                    setFormErrors(errors);
                    throw new Error(t('auth.fixFormErrors'));
                }

                await register({ username, password, full_name: fullName, phone });
                showToast(t('toastMessages.registerSuccess'), 'success');
                // Register currently logs in as the new user, which is typically a passenger
                navigate('/app/home');
            }
        } catch (e: any) {
            const errorMessage = e.message || t('common.error');

            if (errorMessage.includes("اسم المستخدم مستخدم بالفعل") || errorMessage.includes("username")) {
                setFormErrors(prev => ({ ...prev, username: t('auth.usernameTaken') }));
                showToast(t('auth.usernameTaken'), 'error');
            } else if (errorMessage.includes("رقم الهاتف مسجل مسبقاً") || errorMessage.includes("phone")) {
                setFormErrors(prev => ({ ...prev, phone: t('auth.phoneTaken') }));
                showToast(t('auth.phoneTaken'), 'error');
            } else if (errorMessage.includes("البريد الإلكتروني مستخدم بالفعل") || errorMessage.includes("email")) {
                showToast(t('auth.emailTaken'), 'error');
            } else if (errorMessage.includes("اسم المستخدم أو كلمة المرور غير صحيحة")) {
                setFormErrors(prev => ({ ...prev, username: ' ', password: ' ' }));
                showToast(errorMessage, 'error');
            } else {
                // Debugging: Show the API URL in the error message
                import('../../services/api').then(({ API_BASE_URL }) => {
                    showToast(`${errorMessage} (${API_BASE_URL})`, 'error');
                });
            }
        } finally {
            setAuthLoading(false);
        }
    };

    const handleForgotSubmit = async () => {
        setAuthLoading(true);
        try {
            if (forgotStep === 1) {
                const user = await StorageService.findUserByPhone(resetPhone);
                if (!user) throw new Error(t('auth.phoneNotRegistered'));

                // Simulate sending SMS
                showToast(`${t('auth.verificationCode')}: 1234`, 'info');
                setForgotStep(2);
            } else if (forgotStep === 2) {
                if (otp !== '1234') throw new Error(t('auth.invalidCode'));
                setForgotStep(3);
            } else if (forgotStep === 3) {
                if (newPassword.length < 6) throw new Error(t('validation.passwordMinLength'));
                const user = await StorageService.findUserByPhone(resetPhone);
                if (user) {
                    await StorageService.resetUserPassword(user.user_id, newPassword);
                    showToast(t('auth.passwordChanged'), 'success');
                    setView('login');
                    setForgotStep(1);
                    setResetPhone('');
                    setOtp('');
                    setNewPassword('');
                }
            }
        } catch (e: any) {
            showToast(e.message, 'error');
        } finally {
            setAuthLoading(false);
        }
    }

    const { isDark, toggleTheme } = useTheme();
    const { language, setLanguage, t } = useLanguage();

    // Helper for demo quick fill
    const fillCredentials = (u: string, p: string) => {
        setUsername(u);
        setPassword(p);
        setView('login');
        clearErrors();
    }

    return (
        <PageContainer className="flex flex-col items-center justify-center p-6 animate-fade-in bg-gray-50 dark:bg-slate-900">
            <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-purple-100 dark:from-purple-900/30 to-transparent -z-10"></div>

            {/* 🌙🌍 أزرار اللغة والوضع الليلي */}
            <div className="absolute top-4 right-4 flex gap-2 z-50">
                {/* زر تبديل اللغة */}
                <button
                    onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
                    className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-lg border border-white/50 dark:border-slate-700/50 text-gray-600 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 hover:text-purple-600 transition-all"
                    title={language === 'ar' ? 'English' : 'العربية'}
                >
                    <Globe size={20} />
                </button>

                {/* زر تبديل الوضع الليلي */}
                <button
                    onClick={toggleTheme}
                    className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-lg border border-white/50 dark:border-slate-700/50 text-gray-600 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 hover:text-purple-600 transition-all"
                    title={isDark ? 'Light Mode' : 'Dark Mode'}
                >
                    {isDark ? <Sun size={20} /> : <Moon size={20} />}
                </button>
            </div>

            <div className="glass-card w-full max-w-md p-6 sm:p-8 rounded-2xl sm:rounded-[40px] relative overflow-visible shadow-2xl animate-slide-up my-auto border border-white/60 dark:border-slate-700/50 dark:bg-slate-800/90">
                <div className="text-center mb-8">
                    <div className="relative mx-auto mb-6 w-48 h-48 flex items-center justify-center">
                        <div className="absolute inset-0 bg-purple-500/20 blur-[60px] rounded-full animate-pulse-slow"></div>
                        <img
                            src="/logo.png"
                            alt="Safarak Logo"
                            className="w-32 h-32 object-contain drop-shadow-2xl animate-float relative z-10 rounded-2xl"
                        />
                    </div>
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white mb-2 tracking-tight">
                        {view === 'login' ? t('auth.login') :
                            view === 'register' ? t('auth.register') :
                                t('auth.forgotPassword')}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">
                        {
                            view === 'login' ? t('common.welcome') :
                                view === 'register' ? t('app.tagline') :
                                    t('auth.forgotPassword')
                        }
                    </p>
                </div>

                {
                    view === 'forgot' ? (
                        <div className="space-y-4 mb-6">
                            {forgotStep === 1 && (
                                <Input
                                    label="رقم الهاتف"
                                    value={resetPhone}
                                    onChange={e => setResetPhone(e.target.value)}
                                    icon={<Phone size={18} />}
                                    placeholder="09xxxxxxxx"
                                    type="tel"
                                    inputMode="numeric"
                                    autoComplete="tel"
                                    maxLength={10}
                                />
                            )}
                            {forgotStep === 2 && (
                                <Input
                                    label="رمز التحقق (1234)"
                                    value={otp}
                                    onChange={e => setOtp(e.target.value)}
                                    placeholder="----"
                                    className="text-center tracking-widest font-mono text-lg"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={4}
                                />
                            )}
                            {forgotStep === 3 && (
                                <Input
                                    label="كلمة المرور الجديدة"
                                    type="password"
                                    value={newPassword}
                                    onChange={e => setNewPassword(e.target.value)}
                                    icon={<Lock size={18} />}
                                />
                            )}
                            <Button onClick={handleForgotSubmit} loading={authLoading}>
                                {forgotStep === 1 ? 'إرسال الرمز' : forgotStep === 2 ? 'تحقق' : 'حفظ كلمة المرور'}
                            </Button>
                            <button onClick={() => { setView('login'); setForgotStep(1); }} className="w-full text-sm text-gray-400 font-bold mt-2 hover:text-gray-600 transition-colors">إلغاء</button>
                        </div>
                    ) : (
                        <div className="space-y-5 mb-6">
                            {view === 'register' && (
                                <>
                                    <Input
                                        label={t('auth.fullName')}
                                        value={fullName}
                                        onChange={e => { setFullName(e.target.value); if (formErrors.fullName) setFormErrors({ ...formErrors, fullName: '' }) }}
                                        icon={<UserIcon size={18} />}
                                        placeholder={t('auth.fullName')}
                                        error={formErrors.fullName}
                                    />
                                    <Input
                                        label={t('auth.phone')}
                                        value={phone}
                                        onChange={e => { setPhone(e.target.value); if (formErrors.phone) setFormErrors({ ...formErrors, phone: '' }) }}
                                        icon={<Phone size={18} />}
                                        placeholder="09xxxxxxxx"
                                        error={formErrors.phone}
                                        type="tel"
                                        inputMode="numeric"
                                        autoComplete="tel"
                                        maxLength={10}
                                    />
                                </>
                            )}

                            <Input
                                label={t('auth.username')}
                                value={username}
                                onChange={e => { setUsername(e.target.value); if (formErrors.username) setFormErrors({ ...formErrors, username: '' }) }}
                                icon={<UserIcon size={18} />}
                                placeholder="Username"
                                error={formErrors.username}
                            />
                            <Input
                                label={t('auth.password')}
                                type="password"
                                value={password}
                                onChange={e => { setPassword(e.target.value); if (formErrors.password) setFormErrors({ ...formErrors, password: '' }) }}
                                icon={<Lock size={18} />}
                                placeholder="••••••"
                                error={formErrors.password}
                            />
                            {view === 'register' && (
                                <Input
                                    label={t('auth.confirmPassword')}
                                    type="password"
                                    value={confirmPassword}
                                    onChange={e => { setConfirmPassword(e.target.value); if (formErrors.confirmPassword) setFormErrors({ ...formErrors, confirmPassword: '' }) }}
                                    icon={<Lock size={18} />}
                                    placeholder="••••••"
                                    error={formErrors.confirmPassword}
                                />
                            )}

                            {view === 'login' && (
                                <div className="flex justify-end">
                                    <button onClick={() => setView('forgot')} className="text-xs text-primary font-bold hover:text-purple-700 transition-colors">{t('auth.forgotPassword')}</button>
                                </div>
                            )}

                            <Button onClick={handleAuth} loading={authLoading} className="shadow-xl shadow-purple-200/50 w-full">
                                <ArrowRight size={18} className="ml-1" />
                                {view === 'login' ? t('auth.login') : t('auth.register')}
                            </Button>
                        </div>
                    )
                }

                {
                    view !== 'forgot' && (
                        <div className="text-center border-t border-gray-100 dark:border-slate-700 pt-6">
                            <button
                                onClick={() => {
                                    setView(view === 'login' ? 'register' : 'login');
                                    setUsername('');
                                    setPassword('');
                                    setConfirmPassword('');
                                    setFullName('');
                                    setPhone('');
                                    clearErrors();
                                }}
                                className="text-sm font-bold text-primary hover:text-purple-700 transition-all"
                            >
                                {view === 'login' ? t('auth.noAccount') : t('auth.haveAccount')}
                            </button>
                        </div>
                    )
                }

                {/* Development Quick Login Helper (Only in Login Mode) */}
                {
                    view === 'login' && (
                        <div className="pt-6 mt-6 border-t border-gray-100 dark:border-slate-700 opacity-40 hover:opacity-100 transition-opacity duration-300">
                            <p className="text-[10px] text-center text-gray-400 font-bold mb-3 uppercase tracking-widest">تجربة سريعة (مطورين)</p>
                            <div className="grid grid-cols-4 gap-2">
                                <button onClick={() => fillCredentials('admin', '123456')} className="text-[10px] bg-gray-50 dark:bg-slate-700 p-2 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 hover:text-primary font-bold text-gray-500 dark:text-gray-400 transition-colors">Admin</button>
                                <button onClick={() => fillCredentials('manager', '123456')} className="text-[10px] bg-gray-50 dark:bg-slate-700 p-2 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 hover:text-primary font-bold text-gray-500 dark:text-gray-400 transition-colors">Manager</button>
                                <button onClick={() => fillCredentials('staff', '123456')} className="text-[10px] bg-gray-50 dark:bg-slate-700 p-2 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 hover:text-primary font-bold text-gray-500 dark:text-gray-400 transition-colors">Staff</button>
                                <button onClick={() => fillCredentials('ahmed', '123456')} className="text-[10px] bg-gray-50 dark:bg-slate-700 p-2 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 hover:text-primary font-bold text-gray-500 dark:text-gray-400 transition-colors">User</button>
                            </div>
                        </div>
                    )
                }
            </div >

            <p className="mt-8 text-[10px] text-gray-400 font-medium tracking-widest uppercase">جميع الحقوق محفوظة © سفرك 2025</p>
        </PageContainer >
    );
};
