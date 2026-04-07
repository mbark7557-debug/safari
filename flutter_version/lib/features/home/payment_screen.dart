import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/models/models.dart';
import '../../core/providers/providers.dart';
import '../../core/i18n/translations.dart';
import '../../core/services/api_service.dart';
import '../../shared/widgets/common_widgets.dart';

// ============================================================
// PaymentScreen - mirrors the payment step in Home.tsx
// Shows trip summary, bank account, receipt upload, confirm button
// ============================================================
class PaymentScreen extends StatefulWidget {
  final TripModel trip;
  final List<int> selectedSeats;
  final Future<void> Function(String bookingId) onConfirm;
  final VoidCallback onBack;
  final bool isProcessing;

  const PaymentScreen({
    super.key,
    required this.trip,
    required this.selectedSeats,
    required this.onConfirm,
    required this.onBack,
    required this.isProcessing,
  });

  @override
  State<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends State<PaymentScreen> {
  bool _paying = false;

  Future<void> _handlePay() async {
    setState(() => _paying = true);
    try {
      // Check trip hasn't expired
      final now = DateTime.now().millisecondsSinceEpoch;
      final tripTime = DateTime.parse(widget.trip.departureTime).millisecondsSinceEpoch;
      if (tripTime <= now) {
        showToast(context, 'انتهى وقت هذه الرحلة', 'error');
        return;
      }

      // Create booking
      final booking = await ApiService.createBooking(
        tripId: widget.trip.tripId,
        seats: widget.selectedSeats,
        paymentMethod: 'ELECTRONIC',
      );

      final bookingId =
          booking['id']?.toString() ??
          booking['reservation_id']?.toString() ??
          DateTime.now().millisecondsSinceEpoch.toString();

      showToast(context, 'تم إنشاء الحجز بنجاح', 'success');
      await widget.onConfirm(bookingId);
    } catch (e) {
      showToast(
          context,
          e.toString().replaceFirst('Exception: ', ''),
          'error');
    } finally {
      if (mounted) setState(() => _paying = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localeProvider = context.watch<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);
    final total = widget.trip.price * widget.selectedSeats.length;

    return Directionality(
      textDirection: localeProvider.isArabic ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header
                Row(
                  children: [
                    GestureDetector(
                      onTap: widget.onBack,
                      child: Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: isDark ? AppColors.slate800 : Colors.white,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: isDark
                                ? AppColors.slate700
                                : AppColors.borderLight,
                          ),
                        ),
                        child: Icon(Icons.arrow_back_rounded,
                            color: isDark
                                ? AppColors.textSecondaryDark
                                : AppColors.textSecondaryLight),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Text(
                      i18n.t('confirmation.title'),
                      style: GoogleFonts.tajawal(
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        color: isDark
                            ? AppColors.textPrimaryDark
                            : AppColors.textPrimaryLight,
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 24),

                // Trip Summary Card
                // mirrors: <div className="p-6 rounded-[32px] shadow-xl ...">
                Container(
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    color: isDark ? AppColors.slate800 : Colors.white,
                    borderRadius: BorderRadius.circular(28),
                    border: Border.all(
                      color: isDark ? AppColors.slate700 : AppColors.borderLight,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.06),
                        blurRadius: 24,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 4,
                            height: 24,
                            decoration: BoxDecoration(
                              color: AppColors.primary,
                              borderRadius: BorderRadius.circular(4),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            i18n.t('booking.tripSummary'),
                            style: GoogleFonts.tajawal(
                              fontSize: 17,
                              fontWeight: FontWeight.w900,
                              color: isDark
                                  ? AppColors.textPrimaryDark
                                  : AppColors.textPrimaryLight,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),

                      // Summary rows
                      _summaryRow(
                        isDark: isDark,
                        label: i18n.t('trips.route'),
                        value:
                            '${i18n.city(widget.trip.origin)} ← ${i18n.city(widget.trip.destination)}',
                      ),
                      const SizedBox(height: 10),
                      _summaryRow(
                        isDark: isDark,
                        label: i18n.t('trips.date'),
                        value: DateTime.tryParse(widget.trip.departureTime)
                                ?.toString()
                                .split(' ')[0] ??
                            '---',
                      ),
                      const SizedBox(height: 10),
                      _summaryRow(
                        isDark: isDark,
                        label: i18n.t('trips.seats'),
                        value: widget.selectedSeats.join(', '),
                      ),

                      Divider(
                        height: 32,
                        color: isDark ? AppColors.slate700 : AppColors.borderLight,
                      ),

                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            i18n.t('booking.totalAmount'),
                            style: GoogleFonts.tajawal(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              color: isDark
                                  ? AppColors.textSecondaryDark
                                  : AppColors.textSecondaryLight,
                            ),
                          ),
                          Text(
                            '${total.toStringAsFixed(0)} SDG',
                            style: GoogleFonts.tajawal(
                              fontSize: 28,
                              fontWeight: FontWeight.w900,
                              color: AppColors.primary,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),

                // Bank transfer info card
                // mirrors: <div className="p-6 rounded-[32px] ... bg-gradient-to-br from-purple-50 to-white">
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    gradient: isDark
                        ? null
                        : const LinearGradient(
                            colors: [Color(0xFFF5F3FF), Colors.white],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                    color: isDark ? AppColors.slate800 : null,
                    borderRadius: BorderRadius.circular(28),
                    border: Border.all(
                      color: isDark
                          ? AppColors.slate700
                          : const Color(0xFFDDD6FE),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'التحويل البنكي (بنكك / كاش)',
                        style: GoogleFonts.tajawal(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                          color: isDark
                              ? AppColors.purple300
                              : AppColors.purple700,
                        ),
                      ),
                      const SizedBox(height: 8),
                      RichText(
                        text: TextSpan(
                          style: GoogleFonts.tajawal(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: isDark
                                ? AppColors.textSecondaryDark
                                : const Color(0xFF4B5563),
                          ),
                          children: [
                            const TextSpan(text: 'الرجاء تحويل المبلغ لحساب وكالة '),
                            TextSpan(
                              text: widget.trip.agency?.name ?? 'سفرك',
                              style: const TextStyle(
                                fontWeight: FontWeight.w900,
                                color: AppColors.primary,
                              ),
                            ),
                            const TextSpan(text: ' البنكي:'),
                          ],
                        ),
                      ),

                      const SizedBox(height: 12),

                      if (widget.trip.agency?.bankAccountNumber != null &&
                          widget.trip.agency!.bankAccountNumber!.isNotEmpty)
                        // Account number box with copy button
                        Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: isDark ? AppColors.slate900.withOpacity(0.5) : Colors.white,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: isDark
                                  ? AppColors.slate600
                                  : const Color(0xFFDDD6FE),
                              width: 2,
                              style: BorderStyle.solid,
                            ),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'رقم الحساب البنكي',
                                      style: GoogleFonts.tajawal(
                                        fontSize: 10,
                                        fontWeight: FontWeight.w700,
                                        letterSpacing: 1.5,
                                        color: AppColors.textSecondaryLight,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      widget.trip.agency!.bankAccountNumber!,
                                      style: GoogleFonts.robotoMono(
                                        fontSize: 20,
                                        fontWeight: FontWeight.w900,
                                        color: isDark
                                            ? AppColors.emerald500
                                            : AppColors.emerald600,
                                        letterSpacing: -0.5,
                                      ),
                                      textDirection: TextDirection.ltr,
                                    ),
                                  ],
                                ),
                              ),
                              GestureDetector(
                                onTap: () {
                                  Clipboard.setData(ClipboardData(
                                    text: widget.trip.agency!.bankAccountNumber!,
                                  ));
                                  showToast(
                                      context, 'تم نسخ رقم الحساب', 'success');
                                },
                                child: Container(
                                  width: 44,
                                  height: 44,
                                  decoration: BoxDecoration(
                                    color: isDark
                                        ? AppColors.slate700
                                        : AppColors.primaryLight,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Icon(
                                    Icons.copy_rounded,
                                    size: 18,
                                    color: isDark
                                        ? AppColors.textSecondaryDark
                                        : AppColors.primary,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        )
                      else
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: isDark
                                ? const Color(0xFF451A03).withOpacity(0.2)
                                : const Color(0xFFFFFBEB),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: isDark
                                  ? const Color(0xFF92400E).withOpacity(0.3)
                                  : const Color(0xFFFDE68A),
                            ),
                          ),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Icon(Icons.warning_rounded,
                                  size: 16,
                                  color: Color(0xFFB45309)),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'رقم الحساب البنكي غير متوفر للوكالة حالياً. الرجاء مراجعة الموظف في الكاونتر.',
                                  style: GoogleFonts.tajawal(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    color: isDark
                                        ? const Color(0xFFFBBF24)
                                        : const Color(0xFF92400E),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),

                // Receipt upload note
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: isDark ? AppColors.slate800 : Colors.white,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: isDark ? AppColors.slate700 : AppColors.borderLight,
                    ),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.upload_rounded,
                          color: AppColors.primary, size: 20),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'رفع صورة الإيصال',
                              style: GoogleFonts.tajawal(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                color: isDark
                                    ? AppColors.textPrimaryDark
                                    : AppColors.textPrimaryLight,
                              ),
                            ),
                            Text(
                              'يمكنك رفع الإيصال لاحقاً من حجوزاتي',
                              style: GoogleFonts.tajawal(
                                fontSize: 11,
                                color: isDark
                                    ? AppColors.textSecondaryDark
                                    : AppColors.textSecondaryLight,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 20),

                // Confirm button
                AppButton(
                  label: _paying
                      ? i18n.t('confirmation.processing')
                      : 'تأكيد وإصدار الحجز',
                  onPressed: _paying ? null : _handlePay,
                  isLoading: _paying,
                ),

                const SizedBox(height: 32),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _summaryRow({
    required bool isDark,
    required String label,
    required String value,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: isDark
            ? AppColors.slate700.withOpacity(0.5)
            : AppColors.backgroundLight,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: GoogleFonts.tajawal(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: isDark
                  ? AppColors.textSecondaryDark
                  : AppColors.textSecondaryLight,
            ),
          ),
          Text(
            value,
            style: GoogleFonts.tajawal(
              fontSize: 14,
              fontWeight: FontWeight.w900,
              color: isDark
                  ? AppColors.textPrimaryDark
                  : AppColors.textPrimaryLight,
            ),
            textDirection: TextDirection.ltr,
          ),
        ],
      ),
    );
  }
}

extension _ColorExt on AppColors {
  static const slate600 = Color(0xFF475569);
}
