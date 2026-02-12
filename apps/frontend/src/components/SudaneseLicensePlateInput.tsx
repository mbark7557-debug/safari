import React, { useState, useEffect } from 'react';

interface SudaneseLicensePlateInputProps {
    value: string;
    onChange: (value: string) => void;
}

const STATES = [
    { code: 'خ', name: 'الخرطوم' },
    { code: 'ج', name: 'الجزيرة' },
    { code: 'ب', name: 'البحر الأحمر' },
    { code: 'ن', name: 'نهر النيل' },
    { code: 'ش', name: 'الشمالية' },
    { code: 'ك', name: 'كسلا' },
    { code: 'ق', name: 'القضارف' },
    { code: 'س', name: 'سنار' },
    { code: 'ن', name: 'النيل الأزرق' },
    { code: 'ن', name: 'النيل الأبيض' },
    { code: 'ك', name: 'شمال كردفان' },
    { code: 'غ', name: 'غرب كردفان' },
    { code: 'ج', name: 'جنوب كردفان' },
    { code: 'ش', name: 'شمال دارفور' },
    { code: 'غ', name: 'غرب دارفور' },
    { code: 'ج', name: 'جنوب دارفور' },
    { code: 'و', name: 'وسط دارفور' },
    { code: 'ش', name: 'شرق دارفور' },
];

export const SudaneseLicensePlateInput: React.FC<SudaneseLicensePlateInputProps> = ({ value, onChange }) => {
    // Parse initial value "State Series-Number" e.g. "خ 5-1234"
    const parseValue = (val: string) => {
        const parts = val.split('-');
        const rightPart = parts[1] || ''; // Number
        const leftPart = parts[0] || ''; // State + Series

        const stateMatch = leftPart.match(/^([^\s]+)/);
        const state = stateMatch ? stateMatch[1] : 'خ';

        const seriesMatch = leftPart.match(/\s+(.+)$/);
        const series = seriesMatch ? seriesMatch[1] : '';

        return { state, series, number: rightPart };
    };

    const [parts, setParts] = useState(parseValue(value));

    useEffect(() => {
        const newValue = `${parts.state} ${parts.series}-${parts.number}`.trim().replace(/\s+-/, '-');
        if (newValue !== value) {
            onChange(newValue);
        }
    }, [parts]);

    return (
        <div className="flex gap-2 items-end" dir="rtl">
            {/* State Dropdown */}
            <div className="flex-1 min-w-[120px]">
                <label className="block text-xs font-bold text-gray-500 mb-1">الولاية</label>
                <select
                    value={parts.state}
                    onChange={(e) => setParts({ ...parts, state: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                >
                    {STATES.map((s) => (
                        <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                    ))}
                </select>
            </div>

            {/* Series Input (Optional) */}
            <div className="w-20">
                <label className="block text-xs font-bold text-gray-500 mb-1">الحرف/الرقم</label>
                <input
                    type="text"
                    value={parts.series}
                    onChange={(e) => setParts({ ...parts, series: e.target.value.toUpperCase() })}
                    placeholder="5"
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-center focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                    maxLength={3}
                />
            </div>

            <div className="pb-3 text-gray-400 font-bold">-</div>

            {/* Number Input */}
            <div className="flex-[2]">
                <label className="block text-xs font-bold text-gray-500 mb-1">الرقم</label>
                <input
                    type="text"
                    value={parts.number}
                    onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '');
                        setParts({ ...parts, number: val });
                    }}
                    placeholder="1234"
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-center tracking-widest focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                    maxLength={5}
                />
            </div>
        </div>
    );
};
