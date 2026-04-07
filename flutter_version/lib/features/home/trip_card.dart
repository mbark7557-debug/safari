import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/models/models.dart';
import '../../core/providers/providers.dart';
import '../../core/i18n/translations.dart';

class TripCardWidget extends StatelessWidget {
  final TripModel trip;
  final VoidCallback onTap;

  const TripCardWidget({super.key, required this.trip, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localeProvider = context.watch<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);

    final departureTime = DateTime.tryParse(trip.departureTime);
    final timeStr = departureTime != null
        ? '${departureTime.hour.toString().padLeft(2, '0')}:${departureTime.minute.toString().padLeft(2, '0')}'
        : '--:--';
    final dateStr = departureTime != null
        ? '${departureTime.day}/${departureTime.month}/${departureTime.year}'
        : '---';

    Color statusColor;
    String statusText;
    switch (trip.status) {
      case 'scheduled':
        statusColor = AppColors.secondary;
        statusText = 'متاحة';
        break;
      case 'delayed':
        statusColor = AppColors.accent;
        statusText = 'متأخرة';
        break;
      case 'cancelled':
        statusColor = AppColors.danger;
        statusText = 'ملغاة';
        break;
      default:
        statusColor = AppColors.textSecondaryLight;
        statusText = trip.status;
    }

    return GestureDetector(
      onTap: trip.status == 'cancelled' ? null : onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        decoration: BoxDecoration(
          color: isDark ? AppColors.slate800 : Colors.white,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(
            color: isDark ? AppColors.slate700 : AppColors.borderLight,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(isDark ? 0.2 : 0.06),
              blurRadius: 16,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            children: [
              // Route and status row
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Route info
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.radio_button_checked_rounded,
                                size: 16, color: AppColors.primary),
                            const SizedBox(width: 6),
                            Text(
                              i18n.city(trip.origin),
                              style: GoogleFonts.tajawal(
                                fontSize: 16,
                                fontWeight: FontWeight.w900,
                                color: isDark
                                    ? AppColors.textPrimaryDark
                                    : AppColors.textPrimaryLight,
                              ),
                            ),
                          ],
                        ),
                        Padding(
                          padding: const EdgeInsets.only(left: 7),
                          child: Container(
                            width: 2,
                            height: 16,
                            color: isDark
                                ? AppColors.slate700
                                : AppColors.borderLight,
                          ),
                        ),
                        Row(
                          children: [
                            const Icon(Icons.location_on_rounded,
                                size: 16, color: AppColors.danger),
                            const SizedBox(width: 6),
                            Text(
                              i18n.city(trip.destination),
                              style: GoogleFonts.tajawal(
                                fontSize: 16,
                                fontWeight: FontWeight.w900,
                                color: isDark
                                    ? AppColors.textPrimaryDark
                                    : AppColors.textPrimaryLight,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),

                  // Price + status
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '${trip.price.toStringAsFixed(0)} SDG',
                        style: GoogleFonts.tajawal(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          color: AppColors.primary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 3),
                        decoration: BoxDecoration(
                          color: statusColor.withOpacity(0.12),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          statusText,
                          style: GoogleFonts.tajawal(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: statusColor,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),

              const SizedBox(height: 16),
              Divider(
                color: isDark ? AppColors.slate700 : AppColors.borderLight,
                height: 1,
              ),
              const SizedBox(height: 12),

              // Details row: agency, time, date, seats
              Row(
                children: [
                  if (trip.agency != null) ...[
                    _infoChip(
                      isDark: isDark,
                      icon: Icons.business_rounded,
                      label: trip.agency!.name,
                    ),
                    const SizedBox(width: 8),
                  ],
                  _infoChip(
                    isDark: isDark,
                    icon: Icons.access_time_rounded,
                    label: timeStr,
                  ),
                  const SizedBox(width: 8),
                  _infoChip(
                    isDark: isDark,
                    icon: Icons.calendar_today_rounded,
                    label: dateStr,
                  ),
                  const Spacer(),
                  // Arrow CTA
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: AppColors.primaryLight,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(
                      Icons.arrow_forward_rounded,
                      color: AppColors.primary,
                      size: 18,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _infoChip(
      {required bool isDark, required IconData icon, required String label}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate700.withOpacity(0.5) : AppColors.backgroundLight,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon,
              size: 12,
              color: isDark
                  ? AppColors.textSecondaryDark
                  : AppColors.textSecondaryLight),
          const SizedBox(width: 4),
          Text(
            label,
            style: GoogleFonts.tajawal(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: isDark
                  ? AppColors.textSecondaryDark
                  : AppColors.textSecondaryLight,
            ),
          ),
        ],
      ),
    );
  }
}
