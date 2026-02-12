import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

interface TicketData {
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
}

/**
 * Transliterate Arabic text to Latin characters for PDF compatibility
 */
const transliterateArabic = (text: string): string => {
    const arabicToLatin: Record<string, string> = {
        'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th',
        'ج': 'j', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z',
        'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a',
        'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
        'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'a', 'ة': 'a', 'ء': '', 'ئ': 'i',
        'ؤ': 'o', ' ': ' '
    };

    let result = '';
    for (const char of text) {
        result += arabicToLatin[char] ?? char;
    }
    return result;
};

const containsArabic = (text: string): boolean => /[\u0600-\u06FF]/.test(text);

const safePdfText = (text: string): string => {
    if (containsArabic(text)) {
        return transliterateArabic(text);
    }
    return text;
};

/**
 * Generate a PREMIUM professional PDF ticket
 */
export const generateTicketPDF = (ticket: TicketData): void => {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [110, 220] // Ticket-sized
    });

    // === COLORS ===
    const purple = { r: 139, g: 92, b: 246 };
    const darkPurple = { r: 91, g: 33, b: 182 };
    const dark = { r: 30, g: 30, b: 45 };
    const gray = { r: 120, g: 120, b: 140 };
    const lightGray = { r: 240, g: 240, b: 245 };

    // Format data
    const tripDate = new Date(ticket.date);
    const formattedDate = tripDate.toLocaleDateString('en-US', {
        weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
    });
    const formattedTime = tripDate.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
    });

    const passenger = safePdfText(ticket.passengerName);
    const origin = safePdfText(ticket.origin);
    const destination = safePdfText(ticket.destination);
    const agency = safePdfText(ticket.agencyName);
    const busPlate = safePdfText(ticket.busPlate);
    const bookingId = ticket.reservationId.slice(-8).toUpperCase();

    // ============================================
    // HEADER - Purple gradient effect
    // ============================================
    doc.setFillColor(purple.r, purple.g, purple.b);
    doc.rect(0, 0, 110, 40, 'F');

    // Darker overlay for depth
    doc.setFillColor(darkPurple.r, darkPurple.g, darkPurple.b);
    doc.rect(0, 0, 110, 8, 'F');

    // Logo/Brand
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.text('SAFARAK', 55, 22, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('ELECTRONIC TRAVEL TICKET', 55, 32, { align: 'center' });

    // ============================================
    // ROUTE SECTION
    // ============================================
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(8, 48, 94, 35, 4, 4, 'F');

    // Origin
    doc.setTextColor(gray.r, gray.g, gray.b);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('FROM', 15, 56);

    doc.setTextColor(dark.r, dark.g, dark.b);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(origin.slice(0, 12), 15, 65);

    doc.setTextColor(purple.r, purple.g, purple.b);
    doc.setFontSize(10);
    doc.text(formattedTime, 15, 73);

    // Arrow
    doc.setFillColor(purple.r, purple.g, purple.b);
    doc.circle(55, 63, 6, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.text('>', 55, 66, { align: 'center' });

    // Destination
    doc.setTextColor(gray.r, gray.g, gray.b);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('TO', 95, 56, { align: 'right' });

    doc.setTextColor(dark.r, dark.g, dark.b);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(destination.slice(0, 12), 95, 65, { align: 'right' });

    doc.setTextColor(gray.r, gray.g, gray.b);
    doc.setFontSize(10);
    doc.text(formattedDate, 95, 73, { align: 'right' });

    // ============================================
    // TICKET DETAILS GRID
    // ============================================
    let y = 92;
    const leftCol = 15;
    const rightCol = 60;

    // Row 1: Passenger & Booking ID
    doc.setFillColor(lightGray.r, lightGray.g, lightGray.b);
    doc.roundedRect(8, y - 6, 94, 22, 3, 3, 'F');

    doc.setTextColor(gray.r, gray.g, gray.b);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text('PASSENGER', leftCol, y);
    doc.text('BOOKING ID', rightCol, y);

    doc.setTextColor(dark.r, dark.g, dark.b);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(passenger.slice(0, 18), leftCol, y + 8);

    doc.setTextColor(purple.r, purple.g, purple.b);
    doc.text('#' + bookingId, rightCol, y + 8);

    y += 28;

    // Row 2: Seats & Price
    doc.setFillColor(lightGray.r, lightGray.g, lightGray.b);
    doc.roundedRect(8, y - 6, 94, 22, 3, 3, 'F');

    doc.setTextColor(gray.r, gray.g, gray.b);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text('SEATS', leftCol, y);
    doc.text('TOTAL PRICE', rightCol, y);

    doc.setTextColor(dark.r, dark.g, dark.b);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(ticket.seats.join(', '), leftCol, y + 9);

    doc.setTextColor(purple.r, purple.g, purple.b);
    doc.setFontSize(14);
    doc.text(ticket.price.toLocaleString() + ' SDG', rightCol, y + 9);

    y += 28;

    // Row 3: Agency & Bus
    doc.setTextColor(gray.r, gray.g, gray.b);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text('AGENCY', leftCol, y);
    doc.text('BUS PLATE', rightCol, y);

    doc.setTextColor(dark.r, dark.g, dark.b);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(agency.slice(0, 15), leftCol, y + 7);
    doc.text(busPlate || '---', rightCol, y + 7);

    // ============================================
    // TEAR LINE
    // ============================================
    y += 18;
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);

    // Circle cutouts
    doc.setFillColor(245, 245, 250);
    doc.circle(0, y, 5, 'F');
    doc.circle(110, y, 5, 'F');

    // Dashed line effect (multiple small lines)
    for (let x = 10; x < 100; x += 4) {
        doc.line(x, y, x + 2, y);
    }

    // ============================================
    // QR CODE SECTION
    // ============================================
    y += 12;

    // QR Code background
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(30, y, 50, 50, 4, 4, 'F');
    doc.setDrawColor(purple.r, purple.g, purple.b);
    doc.setLineWidth(1);
    doc.roundedRect(30, y, 50, 50, 4, 4, 'S');

    // QR Pattern (simplified visual representation)
    doc.setFillColor(dark.r, dark.g, dark.b);
    // Corner squares
    doc.rect(35, y + 5, 10, 10, 'F');
    doc.rect(65, y + 5, 10, 10, 'F');
    doc.rect(35, y + 35, 10, 10, 'F');
    // Inner pattern for visual appeal
    doc.rect(50, y + 20, 10, 10, 'F');
    doc.rect(42, y + 14, 4, 4, 'F');
    doc.rect(64, y + 30, 4, 4, 'F');
    doc.rect(48, y + 32, 6, 6, 'F');

    y += 55;

    // Scan instruction
    doc.setTextColor(gray.r, gray.g, gray.b);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('SCAN TO VERIFY TICKET', 55, y, { align: 'center' });

    // ============================================
    // FOOTER
    // ============================================
    doc.setFillColor(dark.r, dark.g, dark.b);
    doc.rect(0, 205, 110, 15, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7);
    doc.text('Verify at: safark-backend.onrender.com/verify/' + bookingId, 55, 213, { align: 'center' });

    // STATUS STAMP
    doc.setDrawColor(34, 197, 94); // Green
    doc.setLineWidth(1);
    doc.setTextColor(34, 197, 94);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');

    // Rotated stamp effect - draw at angle
    doc.text('CONFIRMED', 85, 178);
    doc.line(72, 180, 102, 180);

    // Save the PDF
    doc.save(`Safarak-Ticket-${bookingId}.pdf`);
};

/**
 * Share ticket via Web Share API or clipboard
 */
export const shareTicket = async (ticket: TicketData): Promise<boolean> => {
    const tripDate = new Date(ticket.date);
    const bookingId = ticket.reservationId.slice(-8).toUpperCase();

    const shareText = `🎫 SAFARAK E-TICKET

📍 ${ticket.origin} → ${ticket.destination}
📅 ${tripDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
⏰ ${tripDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
💺 Seats: ${ticket.seats.join(', ')}
👤 ${ticket.passengerName}
🚌 ${ticket.agencyName}
💰 ${ticket.price.toLocaleString()} SDG

🔖 Booking ID: #${bookingId}
✅ Verify: https://safark-backend.onrender.com/verify/${ticket.reservationId}`;

    if (navigator.share) {
        try {
            await navigator.share({
                title: 'Safarak E-Ticket',
                text: shareText,
            });
            return true;
        } catch {
            return false;
        }
    }

    try {
        await navigator.clipboard.writeText(shareText);
        return true;
    } catch {
        return false;
    }
};

/**
 * Share a file URI (for mobile after PDF generation)
 */
export const shareTicketFile = async (uri: string, title: string = 'Safarak Ticket'): Promise<void> => {
    try {
        await Share.share({
            title: title,
            url: uri,
            dialogTitle: 'Share Ticket'
        });
    } catch (error) {
        console.error('Share failed', error);
    }
};

/**
 * Generate PDF from HTML element (for when we need to capture React component with real QR)
 */
export const generateTicketPDFFromElement = async (elementId: string, fileName: string): Promise<string | null> => {
    const element = document.getElementById(elementId);
    if (!element) return null;

    try {
        const canvas = await html2canvas(element, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const imgProps = pdf.getImageProperties(imgData);
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

        if (Capacitor.isNativePlatform()) {
            const base64Data = pdf.output('datauristring').split(',')[1];
            const path = `safarak-tickets/${fileName}.pdf`;

            await Filesystem.writeFile({
                path, data: base64Data, directory: Directory.Documents, recursive: true
            });

            const fileUri = await Filesystem.getUri({ directory: Directory.Documents, path });
            return fileUri.uri;
        } else {
            pdf.save(`${fileName}.pdf`);
            return null;
        }
    } catch (error) {
        console.error('PDF Generation failed', error);
        throw error;
    }
};
