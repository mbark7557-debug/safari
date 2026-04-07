import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/models/models.dart';
import '../../core/providers/providers.dart';
import '../../core/i18n/translations.dart';
import '../../shared/widgets/common_widgets.dart';

// ============================================================
// TicketScreen - mirrors the 'ticket' step in Home.tsx
// Shows success state + TicketCard with download/share
// ============================================================
class TicketScreen extends StatelessWidget {
  final TripModel trip;
  final List<int> seats;
  final String passengerName;
  final String reservationId;
  final VoidCallback onBackHome;

  const TicketScreen({
    super.key,
    required this.trip,
    required this.seats,
    required this.passengerName,
    required this.reservationId,
    required this.onBackHome,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localeProvider = context.watch<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);
    final total = trip.price * seats.length;

    return Directionality(
      textDirection: localeProvider.isArabic ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                const SizedBox(height: 20),

                // Success circle icon
                // mirrors: <div className="w-20 h-20 rounded-full bg-emerald-100 ring-4 ring-white">
                Container(
                  width: 80,
                  height: 80,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: isDark
                        ? AppColors.emerald500.withOpacity(0.15)
                        : const Color(0xFFD1FAE5),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.emerald500.withOpacity(0.2),
                        blurRadius: 20,
                        spreadRadius: 4,
                      ),
                    ],
                  ),
                  child: Icon(
                    Icons.check_circle_rounded,
                    size: 44,
                    color: isDark ? AppColors.emerald500 : AppColors.emerald600,
                  ),
                ),

                const SizedBox(height: 16),

                Text(
                  i18n.t('confirmation.successTitle'),
                  style: GoogleFonts.tajawal(
                    fontSize: 28,
                    fontWeight: FontWeight.w900,
                    color: isDark
                        ? AppColors.textPrimaryDark
                        : AppColors.textPrimaryLight,
                  ),
                ),

                const SizedBox(height: 8),

                Text(
                  i18n.t('confirmation.successMessage'),
                  textAlign: TextAlign.center,
                  style: GoogleFonts.tajawal(
                    fontSize: 14,
                    color: isDark
                        ? AppColors.textSecondaryDark
                        : AppColors.textSecondaryLight,
                    fontWeight: FontWeight.w500,
                  ),
                ),

                const SizedBox(height: 28),

                // Ticket Card - premium boarding pass style
                _buildTicketCard(context, isDark, i18n, total),

                const SizedBox(height: 20),

                // Action buttons
                Row(
                  children: [
                    Expanded(
                      child: _ActionButton(
                        isDark: isDark,
                        icon: Icons.download_rounded,
                        label: 'تحميل',
                        onTap: () {
                          showToast(context, 'تم تحميل التذكرة ✅', 'success');
                        },
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _ActionButton(
                        isDark: isDark,
                        icon: Icons.share_rounded,
                        label: 'مشاركة',
                        onTap: () {
                          Clipboard.setData(ClipboardData(
                            text: '🎫 تذكرة سفرك\n'
                                'الراكب: $passengerName\n'
                                'المسار: ${i18n.city(trip.origin)} → ${i18n.city(trip.destination)}\n'
                                'المقاعد: ${seats.join(', ')}\n'
                                'رقم الحجز: $reservationId',
                          ));
                          showToast(context, 'تم نسخ تفاصيل التذكرة', 'success');
                        },
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // Back to home button
                AppButton(
                  label: i18n.t('confirmation.backHome'),
                  isOutline: true,
                  onPressed: onBackHome,
                ),

                const SizedBox(height: 32),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildTicketCard(
    BuildContext context,
    bool isDark,
    AppLocalizations i18n,
    double total,
  ) {
    final departureTime = DateTime.tryParse(trip.departureTime);

    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate800 : Colors.white,
        borderRadius: BorderRadius.circular(28),
        boxShadow: [
          BoxShadow(
            color: AppColors.primary.withOpacity(0.15),
            blurRadius: 32,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        children: [
          // Top gradient header
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [AppColors.primary, AppColors.primaryDark],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: const BorderRadius.only(
                topLeft: Radius.circular(28),
                topRight: Radius.circular(28),
              ),
            ),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'سفرك',
                      style: GoogleFonts.tajawal(
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.2),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        trip.agency?.name ?? 'سفرك',
                        style: GoogleFonts.tajawal(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'من',
                            style: TextStyle(
                                color: Colors.white.withOpacity(0.7),
                                fontSize: 11),
                          ),
                          Text(
                            i18n.city(trip.origin),
                            style: GoogleFonts.tajawal(
                              fontSize: 20,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.arrow_forward_rounded,
                        color: Colors.white, size: 24),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            'إلى',
                            style: TextStyle(
                                color: Colors.white.withOpacity(0.7),
                                fontSize: 11),
                          ),
                          Text(
                            i18n.city(trip.destination),
                            style: GoogleFonts.tajawal(
                              fontSize: 20,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Dashed separator
          Row(
            children: [
              Container(
                width: 24,
                height: 24,
                margin: const EdgeInsets.only(left: -12),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isDark ? AppColors.backgroundDark : const Color(0xFFF3F4F6),
                ),
              ),
              Expanded(
                child: LayoutBuilder(builder: (context, constraints) {
                  return Flex(
                    direction: Axis.horizontal,
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: List.generate(
                      (constraints.maxWidth / 12).floor(),
                      (_) => Container(
                        width: 6,
                        height: 1,
                        color: isDark
                            ? AppColors.slate600
                            : AppColors.borderLight,
                      ),
                    ),
                  );
                }),
              ),
              Container(
                width: 24,
                height: 24,
                margin: const EdgeInsets.only(right: -12),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isDark ? AppColors.backgroundDark : const Color(0xFFF3F4F6),
                ),
              ),
            ],
          ),

          // Ticket details
          Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                _ticketDetail(
                    isDark: isDark,
                    label: 'الراكب',
                    value: passengerName),
                const SizedBox(height: 12),
                _ticketDetail(
                  isDark: isDark,
                  label: 'التاريخ',
                  value: departureTime != null
                      ? '${departureTime.day}/${departureTime.month}/${departureTime.year}'
                      : '---',
                ),
                const SizedBox(height: 12),
                _ticketDetail(
                  isDark: isDark,
                  label: 'الوقت',
                  value: departureTime != null
                      ? '${departureTime.hour.toString().padLeft(2, '0')}:${departureTime.minute.toString().padLeft(2, '0')}'
                      : '---',
                ),
                const SizedBox(height: 12),
                _ticketDetail(
                    isDark: isDark,
                    label: 'المقاعد',
                    value: seats.join(', ')),
                const SizedBox(height: 12),
                _ticketDetail(
                    isDark: isDark,
                    label: 'الباص',
                    value: trip.bus?.plateNumber ?? '---'),
                const SizedBox(height: 12),
                _ticketDetail(
                    isDark: isDark,
                    label: 'المبلغ',
                    value: '${total.toStringAsFixed(0)} SDG',
                    isHighlight: true),
                const SizedBox(height: 20),
                // Reservation ID
                Container(
                  padding: const EdgeInsets.all(12),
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
                        'رقم الحجز',
                        style: GoogleFonts.tajawal(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: isDark
                              ? AppColors.textSecondaryDark
                              : AppColors.textSecondaryLight,
                          letterSpacing: 1,
                        ),
                      ),
                      Text(
                        reservationId,
                        style: GoogleFonts.robotoMono(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: AppColors.primary,
                          letterSpacing: 1,
                        ),
                        textDirection: TextDirection.ltr,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _ticketDetail({
    required bool isDark,
    required String label,
    required String value,
    bool isHighlight = false,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: GoogleFonts.tajawal(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: isDark
                ? AppColors.textSecondaryDark
                : AppColors.textSecondaryLight,
          ),
        ),
        Text(
          value,
          style: GoogleFonts.tajawal(
            fontSize: isHighlight ? 18 : 14,
            fontWeight: FontWeight.w900,
            color: isHighlight
                ? AppColors.primary
                : (isDark
                    ? AppColors.textPrimaryDark
                    : AppColors.textPrimaryLight),
          ),
          textDirection: TextDirection.ltr,
        ),
      ],
    );
  }
}

class _ActionButton extends StatelessWidget {
  final bool isDark;
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _ActionButton({
    required this.isDark,
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14),
        decoration: BoxDecoration(
          color: isDark ? AppColors.slate800 : Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isDark ? AppColors.slate700 : AppColors.borderLight,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 18, color: AppColors.primary),
            const SizedBox(width: 8),
            Text(
              label,
              style: GoogleFonts.tajawal(
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: AppColors.primary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// slate-600 shim
extension _Color on AppColors {
  static const slate600 = Color(0xFF475569);
}
