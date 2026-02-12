import React from 'react';

export const CardSkeleton = () => (
    <div className="bg-white rounded-[32px] p-6 border border-gray-100 space-y-4 animate-pulse">
        <div className="flex justify-between">
            <div className="w-24 h-6 bg-gray-100 rounded-full"></div>
            <div className="w-16 h-6 bg-gray-100 rounded-full"></div>
        </div>
        <div className="space-y-2">
            <div className="w-full h-4 bg-gray-100 rounded-full"></div>
            <div className="w-2/3 h-4 bg-gray-100 rounded-full"></div>
        </div>
        <div className="pt-4 flex justify-between items-center">
            <div className="w-20 h-8 bg-gray-100 rounded-xl"></div>
            <div className="w-24 h-10 bg-gray-100 rounded-xl"></div>
        </div>
    </div>
);

export const ListSkeleton = () => (
    <div className="space-y-4">
        {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
    </div>
);
