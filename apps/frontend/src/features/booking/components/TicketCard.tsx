import React, { useRef, useId } from 'react';
import { Bus, MapPin, Download, Share2, Check } from 'lucide-react';
import QRCode from 'react-qr-code';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/i18n';
import { useToast } from '../../../contexts/ToastContext';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

interface TicketCardProps {
    passengerName: string;
    origin: string;
    destination: string;
    date: string;
    time: string;
    seats: number[];
    price: number;
    reservationId: string;
    agencyName: string;
    busPlate: string;
    onDownload?: () => void;
    onShare?: () => void;
}

const TicketCardComponent: React.FC<TicketCardProps> = ({
    passengerName, origin, destination, date, time, seats, price,
    reservationId, agencyName, busPlate, onDownload, onShare
}) => {
    const { language, t } = useLanguage();
    const { showToast } = useToast();
    const printableRef = useRef<HTMLDivElement>(null);
    const ticketId = useId().replace(/:/g, '');
    const isAr = language === 'ar';
    const bookingId = reservationId.slice(-8).toUpperCase();
    const verifyUrl = `https://safark-backend.onrender.com/api/bookings/verify/${reservationId}`;

    const tripDate = new Date(date);
    const formattedDate = tripDate.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
        weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
    });
    const formattedTime = tripDate.toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
    });

    const handleDownload = async () => {
        if (onDownload) {
            onDownload();
            return;
        }

        const element = printableRef.current;
        if (!element) return;

        try {
            // عرض العنصر المخفي مؤقتاً
            element.style.position = 'fixed';
            element.style.top = '0';
            element.style.left = '0';
            element.style.zIndex = '-9999';
            element.style.display = 'block';
            element.style.opacity = '1';
            element.style.visibility = 'visible';

            // انتظار render الـ QR Code
            await new Promise(resolve => setTimeout(resolve, 300));

            const canvas = await html2canvas(element, {
                scale: 3, // جودة عالية
                useCORS: true,
                backgroundColor: '#ffffff',
                logging: false,
                allowTaint: true,
                width: 400,
                height: 780
            });

            // إخفاء العنصر مرة أخرى
            element.style.display = 'none';

            const imgData = canvas.toDataURL('image/png', 1.0);
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: [105, 200] // حجم التذكرة المناسب
            });

            pdf.addImage(imgData, 'PNG', 0, 0, 105, 200);

            if (Capacitor.isNativePlatform()) {
                const base64Data = pdf.output('datauristring').split(',')[1];
                const fileName = `Safarak-Ticket-${bookingId}.pdf`;

                try {
                    const result = await Filesystem.writeFile({
                        path: fileName,
                        data: base64Data,
                        directory: Directory.Documents,
                        recursive: true
                    });

                    const fileUri = result.uri;

                    await Share.share({
                        title: isAr ? 'تذكرة سفرك' : 'Safarak Ticket',
                        text: isAr ? `تذكرة رحلة ${origin} إلى ${destination}` : `Trip ticket ${origin} to ${destination}`,
                        url: fileUri,
                        dialogTitle: isAr ? 'مشاركة التذكرة' : 'Share Ticket'
                    });

                    showToast(isAr ? 'تم تجهيز التذكرة' : 'Ticket ready', 'success');
                } catch (e) {
                    console.error('Mobile save failed', e);
                    // Fallback to basic share if filesystem fails
                    const base64PDF = pdf.output('datauristring');
                    await Share.share({
                        title: isAr ? 'تذكرة سفرك' : 'Safarak Ticket',
                        url: base64PDF,
                    });
                }
            } else {
                pdf.save(`Safarak-Ticket-${bookingId}.pdf`);
                showToast(isAr ? 'تم تحميل التذكرة بنجاح' : 'Ticket downloaded successfully', 'success');
            }
        } catch (error) {
            console.error('PDF generation failed:', error);
            element.style.display = 'none';
            showToast(isAr ? 'فشل تحميل التذكرة' : 'Failed to download ticket', 'error');
        }
    };

    const handleShare = async () => {
        if (onShare) {
            onShare();
            return;
        }

        const shareText = `🎫 Safarak E-Ticket\n\n📍 ${origin} → ${destination}\n📅 ${formattedDate}\n⏰ ${formattedTime}\n💺 ${isAr ? 'المقاعد' : 'Seats'}: ${seats.join(', ')}\n👤 ${passengerName}\n💰 ${price.toLocaleString()} SDG\n\n🔖 #${bookingId}\n✅ ${verifyUrl}`;

        try {
            await Share.share({
                title: 'Safarak Ticket',
                text: shareText,
                dialogTitle: isAr ? 'مشاركة التذكرة' : 'Share Ticket'
            });
        } catch (error) {
            // If native share fails or cancel, try clipboard as fallback
            try {
                await navigator.clipboard.writeText(shareText);
                showToast(isAr ? 'تم نسخ التذكرة' : 'Ticket copied to clipboard', 'success');
            } catch { }
        }
    };

    return (
        <>
            {/* Visible Ticket Card */}
            <div className="bg-white dark:bg-gray-800 rounded-[32px] overflow-hidden shadow-xl border border-gray-100 dark:border-gray-700 relative group transition-colors duration-300">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary via-purple-400 to-primary bg-[length:200%_100%] animate-gradient"></div>
                <div className="p-6">
                    {/* Header */}
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h3 className="text-xl font-black text-gray-900 dark:text-white mb-1">{origin} ← {destination}</h3>
                            <p className="text-sm font-bold text-gray-400 dark:text-gray-500 flex items-center gap-2">
                                <Bus size={14} />
                                {formattedDate}
                            </p>
                        </div>
                        <div className="bg-gray-900 dark:bg-primary text-white px-4 py-2 rounded-xl font-black text-sm shadow-lg shadow-gray-200 dark:shadow-none">
                            {price.toLocaleString()} {isAr ? 'ج.س' : 'SDG'}
                        </div>
                    </div>

                    {/* Details */}
                    <div className="space-y-4 mb-6">
                        <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-2xl">
                            <div className="w-10 h-10 bg-white dark:bg-gray-700 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-300 shadow-sm">
                                <MapPin size={18} />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-gray-400 dark:text-gray-400">{isAr ? 'نقطة الانطلاق' : 'Departure'}</p>
                                <p className="text-sm font-black text-gray-900 dark:text-white">{isAr ? `الميناء البري - ${origin}` : `${origin} Bus Station`}</p>
                            </div>
                        </div>

                        <div className="flex justify-between items-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-2xl border border-purple-100 dark:border-purple-800/30">
                            <span className="text-xs font-bold text-purple-400 dark:text-purple-300">{isAr ? 'المقاعد المحجوزة' : 'Booked Seats'}</span>
                            <span className="font-black text-primary dir-ltr">{seats.join(', ')}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-2xl">
                                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-400">{isAr ? 'المسافر' : 'Passenger'}</p>
                                <p className="text-xs font-black text-gray-900 dark:text-white">{passengerName}</p>
                            </div>
                            <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-2xl">
                                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-400">{isAr ? 'رقم الحجز' : 'Booking ID'}</p>
                                <p className="text-xs font-black text-gray-900 dark:text-white font-mono">#{bookingId}</p>
                            </div>
                        </div>

                        {/* QR Code Section */}
                        <div className="flex justify-center py-4 bg-white dark:bg-white rounded-2xl border border-gray-100 dark:border-gray-200 shadow-sm">
                            <div style={{ height: "auto", margin: "0 auto", maxWidth: 128, width: "100%" }}>
                                <QRCode
                                    size={256}
                                    style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                                    value={verifyUrl}
                                    viewBox={`0 0 256 256`}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <Button variant="outline" size="sm" onClick={handleDownload} className="flex-1 dark:border-gray-600 dark:text-white dark:hover:bg-gray-700">
                            <Download size={16} /> {isAr ? 'تحميل PDF' : 'Download'}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={handleShare} className="px-3 dark:text-white dark:hover:bg-gray-700">
                            <Share2 size={18} />
                        </Button>
                    </div>
                </div>

                {/* Decorative Circles */}
                <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-gray-100 dark:bg-slate-950 rounded-full"></div>
                <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-gray-100 dark:bg-slate-950 rounded-full"></div>
            </div>

            {/* Hidden Printable Ticket (for html2canvas) */}
            <div
                ref={printableRef}
                id={`ticket-print-${ticketId}`}
                style={{
                    display: 'none',
                    width: '400px',
                    fontFamily: 'Arial, sans-serif',
                    backgroundColor: '#ffffff',
                    padding: '0',
                    boxSizing: 'border-box'
                }}
            >
                {/* Purple Header */}
                <div style={{
                    background: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 50%, #6D28D9 100%)',
                    padding: '30px 20px',
                    textAlign: 'center',
                    borderRadius: '0'
                }}>
                    <div style={{ color: '#ffffff', fontSize: '36px', fontWeight: 'bold', letterSpacing: '2px' }}>
                        SAFARAK
                    </div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '12px', marginTop: '5px' }}>
                        ELECTRONIC TRAVEL TICKET
                    </div>
                </div>

                {/* White Content Area */}
                <div style={{ padding: '20px', backgroundColor: '#ffffff' }}>
                    {/* Route Section */}
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '20px',
                        backgroundColor: '#F8F8FC',
                        borderRadius: '16px',
                        marginBottom: '20px'
                    }}>
                        <div style={{ textAlign: 'left' }}>
                            <div style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 'bold' }}>FROM</div>
                            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#1F2937' }}>{origin}</div>
                            <div style={{ fontSize: '14px', color: '#8B5CF6', fontWeight: 'bold' }}>{formattedTime}</div>
                        </div>
                        <div style={{
                            width: '44px',
                            height: '44px',
                            backgroundColor: '#8B5CF6',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                            fontSize: '24px',
                            lineHeight: '1',
                            flexShrink: 0
                        }}>
                            ➜
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 'bold' }}>TO</div>
                            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#1F2937' }}>{destination}</div>
                            <div style={{ fontSize: '14px', color: '#6B7280' }}>{formattedDate}</div>
                        </div>
                    </div>

                    {/* Details Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
                        <div style={{ backgroundColor: '#F8F8FC', padding: '15px', borderRadius: '12px' }}>
                            <div style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 'bold' }}>PASSENGER</div>
                            <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#1F2937' }}>{passengerName}</div>
                        </div>
                        <div style={{ backgroundColor: '#F8F8FC', padding: '15px', borderRadius: '12px' }}>
                            <div style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 'bold' }}>BOOKING ID</div>
                            <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#8B5CF6' }}>#{bookingId}</div>
                        </div>
                        <div style={{ backgroundColor: '#F8F8FC', padding: '15px', borderRadius: '12px' }}>
                            <div style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 'bold' }}>SEATS</div>
                            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1F2937' }}>{seats.join(', ')}</div>
                        </div>
                        <div style={{ backgroundColor: '#F8F8FC', padding: '15px', borderRadius: '12px' }}>
                            <div style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 'bold' }}>TOTAL PRICE</div>
                            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#8B5CF6' }}>{price.toLocaleString()} SDG</div>
                        </div>
                    </div>

                    {/* Agency Row */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <div>
                            <div style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 'bold' }}>AGENCY</div>
                            <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#1F2937' }}>{agencyName}</div>
                        </div>
                        <div>
                            <div style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 'bold' }}>BUS PLATE</div>
                            <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#1F2937' }}>{busPlate || '---'}</div>
                        </div>
                    </div>

                    {/* Tear Line */}
                    <div style={{
                        borderTop: '2px dashed #E5E7EB',
                        margin: '20px -20px',
                        position: 'relative'
                    }}>
                        <div style={{
                            position: 'absolute',
                            left: '-10px',
                            top: '-10px',
                            width: '20px',
                            height: '20px',
                            backgroundColor: '#ffffff',
                            borderRadius: '50%',
                            border: '2px solid #E5E7EB'
                        }}></div>
                        <div style={{
                            position: 'absolute',
                            right: '-10px',
                            top: '-10px',
                            width: '20px',
                            height: '20px',
                            backgroundColor: '#ffffff',
                            borderRadius: '50%',
                            border: '2px solid #E5E7EB'
                        }}></div>
                    </div>

                    {/* QR Code */}
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        padding: '20px',
                        backgroundColor: '#FAFAFA',
                        borderRadius: '16px',
                        border: '2px solid #8B5CF6'
                    }}>
                        <div style={{ backgroundColor: '#ffffff', padding: '15px', borderRadius: '12px', marginBottom: '10px' }}>
                            <QRCode
                                size={120}
                                value={verifyUrl}
                                level="H"
                            />
                        </div>
                        <div style={{ fontSize: '11px', color: '#6B7280', textAlign: 'center' }}>
                            SCAN TO VERIFY TICKET
                        </div>
                    </div>

                    {/* Confirmed Badge */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        marginTop: '20px',
                        padding: '12px',
                        backgroundColor: '#DCFCE7',
                        borderRadius: '12px',
                        border: '2px solid #22C55E'
                    }}>
                        <div style={{ color: '#22C55E', fontSize: '20px' }}>✓</div>
                        <div style={{ color: '#15803D', fontWeight: 'bold', fontSize: '16px' }}>CONFIRMED</div>
                    </div>
                </div>

                {/* Footer */}
                <div style={{
                    backgroundColor: '#1F2937',
                    padding: '15px',
                    textAlign: 'center',
                    color: '#9CA3AF',
                    fontSize: '10px'
                }}>
                    Verify at: safark-backend.onrender.com/verify/{bookingId}
                </div>
            </div>
        </>
    );
};

export const TicketCard = React.memo(TicketCardComponent);
