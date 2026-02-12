import React from 'react';
import { StatCardProps } from '../types';
import { useTheme } from '../contexts/ThemeContext';

export const StatCard: React.FC<StatCardProps> = ({ title, value, trend, icon, color }) => {
  const { isDark } = useTheme();

  return (
    <div className={`glass-card p-4 sm:p-5 rounded-2xl sm:rounded-[24px] flex flex-col justify-between relative overflow-hidden group transition-all hover:-translate-y-1 duration-300 h-full ${isDark ? 'border-slate-700' : ''}`}>
      <div className={`absolute top-0 right-0 w-16 h-16 ${color} opacity-5 rounded-bl-[30px] transition-all group-hover:scale-110`}></div>

      <div className="flex justify-between items-start mb-3">
        <div className={`p-3 rounded-xl text-white ${color}`}>
          {icon}
        </div>
        {trend && <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${isDark ? 'bg-green-900/30 text-green-400' : 'bg-green-50 text-green-600'}`}>{trend}</span>}
      </div>

      <div>
        <p className={`text-xs font-bold mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{title}</p>
        <h3 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>{value}</h3>
      </div>
    </div>
  );
};
