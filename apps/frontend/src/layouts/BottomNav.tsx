
import { motion } from 'framer-motion';
import { Home, MessageSquare, User, BusFront, LayoutDashboard, Compass } from 'lucide-react';
import { Tab, UserRole } from '../types';
import { useLanguage } from '../i18n';

import { useNavigate, useLocation } from 'react-router-dom';

interface BottomNavProps {
  role: UserRole;
}

export const BottomNav: React.FC<BottomNavProps> = ({ role }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  const getNavItems = () => {
    const common = [
      { id: Tab.PROFILE, path: '/app/profile', icon: <User size={24} />, label: t('nav.profile') },
    ];

    if (role === 'passenger') {
      return [
        { id: Tab.HOME, path: '/app/home', icon: <Home size={24} />, label: t('nav.home') },
        { id: Tab.TRIPS, path: '/app/trips', icon: <BusFront size={24} />, label: t('nav.myTrips') },
        ...common
      ];
    } else {
      return [
        { id: Tab.DASHBOARD, path: '/app/dashboard', icon: <LayoutDashboard size={24} />, label: t('admin.dashboard') },
        ...common
      ];
    }
  };

  const navItems = getNavItems();

  return (
    <div className="fixed bottom-0 left-0 w-full z-[var(--z-bottom-nav)] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-gray-100 dark:border-gray-800 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around w-full h-[80px] px-2">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className="group flex flex-1 flex-col items-center justify-center gap-1 h-full focus:outline-none"
            >
              {/* Active Indicator Pill */}
              <div className={`relative px-5 py-1.5 rounded-full transition-all duration-300 ease-out ${isActive
                ? 'bg-primary shadow-lg shadow-purple-200 dark:shadow-none scale-110'
                : 'bg-transparent group-hover:bg-gray-50 dark:group-hover:bg-gray-800'
                }`}>
                <div className={`transition-colors duration-300 ${isActive ? 'text-white' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-300'}`}>
                  {item.icon}
                </div>
              </div>

              {/* Label */}
              <span className={`text-[12px] font-bold transition-all duration-300 ${isActive
                ? 'text-primary translate-y-0 opacity-100'
                : 'text-gray-400 dark:text-gray-600 translate-y-1 opacity-100'
                }`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
