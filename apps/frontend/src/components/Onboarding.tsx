import React, { useState } from 'react';
import { Search, Ticket, Bus, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../i18n';
import { useTheme } from '../contexts/ThemeContext';

interface OnboardingProps {
    onComplete: () => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
    const [step, setStep] = useState(0);
    const { t } = useLanguage();
    const { isDark } = useTheme();

    const slides = [
        {
            icon: <Search size={64} className="text-white" />,
            title: t('onboarding.searchEasily'),
            desc: t('onboarding.searchDesc'),
            color: "bg-blue-500"
        },
        {
            icon: <Ticket size={64} className="text-white" />,
            title: t('onboarding.bookTicket'),
            desc: t('onboarding.bookDesc'),
            color: "bg-purple-600"
        },
        {
            icon: <Bus size={64} className="text-white" />,
            title: t('onboarding.travelSafely'),
            desc: t('onboarding.travelDesc'),
            color: "bg-emerald-500"
        }
    ];

    const handleNext = () => {
        if (step < slides.length - 1) setStep(step + 1);
        else onComplete();
    };

    return (
        <div className={`fixed inset-0 z-50 flex flex-col ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
            {/* Image Area */}
            <div className={`flex-1 relative transition-colors duration-500 ease-in-out ${slides[step].color} flex items-center justify-center rounded-b-[50px] shadow-xl`}>
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
                <div className="bg-white/20 backdrop-blur-md p-10 rounded-full shadow-2xl animate-float border border-white/30">
                    {slides[step].icon}
                </div>
            </div>

            {/* Text Area */}
            <div className="flex-1 flex flex-col items-center justify-between p-8 pb-12">
                <div className="text-center mt-8 space-y-4 max-w-xs">
                    <h2 className={`text-3xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{slides[step].title}</h2>
                    <p className={`font-medium leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{slides[step].desc}</p>
                </div>

                <div className="w-full space-y-8">
                    {/* Dots */}
                    <div className="flex justify-center gap-2">
                        {slides.map((_, i) => (
                            <div key={i} className={`h-2 rounded-full transition-all duration-300 ${i === step ? `w-8 ${slides[step].color.replace('bg-', 'bg-')}` : `w-2 ${isDark ? 'bg-slate-700' : 'bg-gray-200'}`}`}></div>
                        ))}
                    </div>

                    <button
                        onClick={handleNext}
                        className={`w-full py-5 rounded-3xl font-bold text-lg shadow-2xl active:scale-[0.98] transition-transform flex items-center justify-center gap-3 ${isDark ? 'bg-primary text-white' : 'bg-gray-900 text-white'}`}
                    >
                        {step === slides.length - 1 ? t('onboarding.startNow') : t('common.next')}
                        <ArrowLeft size={20} className="rtl:rotate-0" />
                    </button>
                </div>
            </div>
        </div>
    );
};
