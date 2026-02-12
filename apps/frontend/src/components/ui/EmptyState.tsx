import React from 'react';

export const EmptyState: React.FC<{ icon: React.ReactNode, title: string, description: string, action?: React.ReactNode }> = ({ icon, title, description, action }) => (
    <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6 text-gray-400">
            {icon}
        </div>
        <h3 className="text-xl font-black text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-500 max-w-xs mx-auto mb-8">{description}</p>
        {action}
    </div>
);
