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

// Filter type - mirrors 'upcoming' | 'completed' | 'cancelled'
enum BookingFilter { upcoming, completed, cancelled }

class MyTripsScreen extends StatefulWidget {
  const MyTripsScreen({super.key});

  @override
  State<MyTripsScreen> createState() => _MyTripsScreenState();
}

class _MyTripsScreenState extends State<MyTripsScreen> {
  BookingFilter _filter = BookingFilter.upcoming;
  List<ReservationModel> _trips = [];
  bool _loading = true;
  ReservationModel? _selectedTicket;
  String? _processingId;

  @override
  void initState() {
    super.initState();
    _loadBookings();
  }

  Future<void> _loadBookings() async {
    setState(() => _loading = true);
    try {
      final data = await ApiService.getMyBookings();
      setState(() => _trips = data);
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  List<ReservationModel> get _filteredTrips {
    return _trips.where((t) {
      final tripDate = t.tripDetails != null
          ? DateTime.tryParse(t.tripDetails!.departureTime)
          : null;
      final now = DateTime.now();

      if (t.status == 'cancelled') return _filter == BookingFilter.cancelled;
      if (_filter == BookingFilter.completed) {
        return tripDate != null && tripDate.isBefore(now);
      }
      if (_filter == BookingFilter.upcoming) {
        return tripDate != null && !tripDate.isBefore(now);
      }
      return true;
    }).toList();
  }

  Future<void> _cancelBooking(String id) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تأكيد الإلغاء'),
        content: const Text('هل أنت متأكد من إلغاء هذا الحجز؟'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('لا')),
          TextButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('نعم، إلغاء',
                  style: TextStyle(color: AppColors.danger))),
        ],
      ),
    );
    if (confirm != true) return;

    setState(() => _processingId = id);
    try {
      await ApiService.cancelBooking(id);
      showToast(context, 'تم إلغاء الحجز', 'success');
      await _loadBookings();
    } catch (e) {
      showToast(context, e.toString().replaceFirst('Exception: ', ''), 'error');
    } finally {
      if (mounted) setState(() => _processingId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localeProvider = context.watch<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);
    final authProvider = context.watch<AuthProvider>();

    return Directionality(
      textDirection: localeProvider.isArabic ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
        body: SafeArea(
          child: Column(
            children: [
              // Header
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          i18n.t('myTrips.title'),
                          style: GoogleFonts.tajawal(
                            fontSize: 32,
                            fontWeight: FontWeight.w900,
                            color: isDark
                                ? AppColors.textPrimaryDark
                                : AppColors.textPrimaryLight,
                          ),
                        ),
                        Text(
                          'كل حجوزاتك في مكان واحد',
                          style: GoogleFonts.tajawal(
                            fontSize: 14,
                            color: isDark
                                ? AppColors.textSecondaryDark
                                : AppColors.textSecondaryLight,
                          ),
                        ),
                      ],
                    ),
                    Row(
                      children: [
                        GestureDetector(
                          onTap: () async {
                            await authProvider.logout();
                            if (mounted) {
                              Navigator.pushReplacementNamed(context, '/auth');
                            }
                          },
                          child: Container(
                            width: 48,
                            height: 48,
                            decoration: BoxDecoration(
                              color: isDark ? AppColors.slate800 : Colors.white,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: isDark
                                    ? AppColors.slate700
                                    : AppColors.borderLight,
                              ),
                            ),
                            child: Icon(Icons.logout_rounded,
                                color: isDark
                                    ? AppColors.textSecondaryDark
                                    : AppColors.textSecondaryLight,
                                size: 22),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [
                                Color(0xFFEDE9FE),
                                Colors.white,
                              ],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: const Color(0xFFDDD6FE),
                            ),
                          ),
                          child: const Icon(Icons.confirmation_number_rounded,
                              color: AppColors.primary, size: 24),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 16),

              // Filter tabs - mirrors the tab row in original
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Container(
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(
                    color: isDark
                        ? AppColors.slate800.withOpacity(0.8)
                        : Colors.white.withOpacity(0.8),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isDark
                          ? AppColors.slate700
                          : Colors.white.withOpacity(0.5),
                    ),
                  ),
                  child: Row(
                    children: BookingFilter.values.map((f) {
                      final isActive = _filter == f;
                      final label = f == BookingFilter.upcoming
                          ? 'القادمة'
                          : f == BookingFilter.completed
                              ? 'المكتملة'
                              : 'الملغاة';
                      return Expanded(
                        child: GestureDetector(
                          onTap: () => setState(() => _filter = f),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            decoration: BoxDecoration(
                              color: isActive
                                  ? (isDark ? AppColors.primary : const Color(0xFF111827))
                                  : Colors.transparent,
                              borderRadius: BorderRadius.circular(14),
                              boxShadow: isActive
                                  ? [
                                      BoxShadow(
                                        color: Colors.black.withOpacity(0.15),
                                        blurRadius: 8,
                                        offset: const Offset(0, 2),
                                      )
                                    ]
                                  : null,
                            ),
                            child: Text(
                              label,
                              textAlign: TextAlign.center,
                              style: GoogleFonts.tajawal(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: isActive
                                    ? Colors.white
                                    : (isDark
                                        ? AppColors.textSecondaryDark
                                        : AppColors.textSecondaryLight),
                              ),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ),

              const SizedBox(height: 16),

              // Content
              Expanded(
                child: _loading
                    ? const Center(
                        child: CircularProgressIndicator(color: AppColors.primary))
                    : _filteredTrips.isEmpty
                        ? _buildEmpty(isDark, i18n)
                        : ListView.separated(
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            itemCount: _filteredTrips.length,
                            separatorBuilder: (_, __) =>
                                const SizedBox(height: 16),
                            itemBuilder: (context, index) =>
                                _buildBookingCard(
                              context,
                              _filteredTrips[index],
                              isDark,
                              i18n,
                            ),
                          ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildEmpty(bool isDark, AppLocalizations i18n) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 100,
              height: 100,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: isDark ? AppColors.slate800 : Colors.white,
                boxShadow: [
                  BoxShadow(
                    color: AppColors.primary.withOpacity(0.1),
                    blurRadius: 24,
                    spreadRadius: 4,
                  ),
                ],
              ),
              child: Icon(Icons.confirmation_number_outlined,
                  size: 48,
                  color: isDark
                      ? AppColors.textSecondaryDark
                      : const Color(0xFFD1D5DB)),
            ),
            const SizedBox(height: 24),
            Text(
              _filter == BookingFilter.upcoming
                  ? 'لا توجد رحلات قادمة'
                  : _filter == BookingFilter.completed
                      ? 'لا توجد رحلات مكتملة'
                      : 'لا توجد رحلات ملغاة',
              style: GoogleFonts.tajawal(
                fontSize: 22,
                fontWeight: FontWeight.w900,
                color: isDark
                    ? AppColors.textPrimaryDark
                    : AppColors.textPrimaryLight,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              _filter == BookingFilter.upcoming
                  ? 'ابدأ بالبحث عن رحلة من الصفحة الرئيسية'
                  : 'لا توجد سجلات في هذا القسم',
              textAlign: TextAlign.center,
              style: GoogleFonts.tajawal(
                color: isDark
                    ? AppColors.textSecondaryDark
                    : AppColors.textSecondaryLight,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBookingCard(BuildContext context, ReservationModel booking,
      bool isDark, AppLocalizations i18n) {
    final trip = booking.tripDetails;
    final isUpcoming = _filter == BookingFilter.upcoming;

    Color statusColor;
    String statusText;
    IconData statusIcon;

    switch (booking.status.toUpperCase()) {
      case 'CANCELLED':
        statusColor = AppColors.danger;
        statusText = 'ملغى';
        statusIcon = Icons.cancel_rounded;
        break;
      case 'PENDING_PAYMENT':
        statusColor = AppColors.accent;
        statusText = 'بانتظار الدفع';
        statusIcon = Icons.warning_rounded;
        break;
      case 'PENDING_VERIFICATION':
        statusColor = Colors.blue;
        statusText = 'قيد المراجعة';
        statusIcon = Icons.hourglass_top_rounded;
        break;
      default:
        statusColor = AppColors.secondary;
        statusText = isUpcoming ? 'مؤكد' : 'مكتمل';
        statusIcon = Icons.check_circle_rounded;
    }

    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate800 : Colors.white,
        borderRadius: BorderRadius.circular(28),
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
      child: Column(
        children: [
          // Main content
          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                // Agency + status
                Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: isDark
                            ? AppColors.primary.withOpacity(0.2)
                            : AppColors.primaryLight,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Center(
                        child: Text(
                          trip?.agency?.name.substring(0, 1).toUpperCase() ??
                              'S',
                          style: GoogleFonts.tajawal(
                            fontSize: 18,
                            fontWeight: FontWeight.w900,
                            color: AppColors.primary,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            trip?.agency?.name ?? 'سفرك',
                            style: GoogleFonts.tajawal(
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                              color: isDark
                                  ? AppColors.textPrimaryDark
                                  : AppColors.textPrimaryLight,
                            ),
                          ),
                          Text(
                            '#${booking.reservationId.length > 6 ? booking.reservationId.substring(booking.reservationId.length - 6) : booking.reservationId}',
                            style: GoogleFonts.tajawal(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: isDark
                                  ? AppColors.textSecondaryDark
                                  : AppColors.textSecondaryLight,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 5),
                      decoration: BoxDecoration(
                        color: statusColor.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(statusIcon, size: 12, color: statusColor),
                          const SizedBox(width: 4),
                          Text(
                            statusText,
                            style: GoogleFonts.tajawal(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: statusColor,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                // Route with bus icon
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        children: [
                          Text(
                            'من',
                            style: TextStyle(
                              fontSize: 10,
                              color: isDark
                                  ? AppColors.textSecondaryDark
                                  : AppColors.textSecondaryLight,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            trip != null ? i18n.city(trip.origin) : '---',
                            style: GoogleFonts.tajawal(
                              fontSize: 20,
                              fontWeight: FontWeight.w900,
                              color: isDark
                                  ? AppColors.textPrimaryDark
                                  : AppColors.textPrimaryLight,
                            ),
                          ),
                          if (trip != null)
                            Container(
                              margin: const EdgeInsets.only(top: 4),
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 8, vertical: 2),
                              decoration: BoxDecoration(
                                color: AppColors.primaryLight,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                DateTime.tryParse(trip.departureTime) != null
                                    ? '${DateTime.parse(trip.departureTime).hour.toString().padLeft(2, '0')}:${DateTime.parse(trip.departureTime).minute.toString().padLeft(2, '0')}'
                                    : '--:--',
                                style: GoogleFonts.tajawal(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.primary,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: isDark
                              ? AppColors.slate700
                              : AppColors.borderLight,
                        ),
                        color: isDark ? AppColors.slate800 : Colors.white,
                      ),
                      child: Icon(Icons.directions_bus_rounded,
                          size: 20,
                          color: isDark
                              ? AppColors.textSecondaryDark
                              : const Color(0xFFD1D5DB)),
                    ),
                    Expanded(
                      child: Column(
                        children: [
                          Text(
                            'إلى',
                            style: TextStyle(
                              fontSize: 10,
                              color: isDark
                                  ? AppColors.textSecondaryDark
                                  : AppColors.textSecondaryLight,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            trip != null ? i18n.city(trip.destination) : '---',
                            style: GoogleFonts.tajawal(
                              fontSize: 20,
                              fontWeight: FontWeight.w900,
                              color: isDark
                                  ? AppColors.textPrimaryDark
                                  : AppColors.textPrimaryLight,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // Info grid: date, seats, bus
                Row(
                  children: [
                    Expanded(
                        child: _infoBox(
                            isDark: isDark,
                            icon: Icons.calendar_today_rounded,
                            label: 'التاريخ',
                            value: trip != null &&
                                    DateTime.tryParse(trip.departureTime) != null
                                ? '${DateTime.parse(trip.departureTime).day}/${DateTime.parse(trip.departureTime).month}'
                                : '---')),
                    const SizedBox(width: 8),
                    Expanded(
                        child: _infoBox(
                            isDark: isDark,
                            icon: Icons.event_seat_rounded,
                            label: 'المقاعد',
                            value: booking.seats.join(', '))),
                    const SizedBox(width: 8),
                    Expanded(
                        child: _infoBox(
                            isDark: isDark,
                            icon: Icons.directions_bus_rounded,
                            label: 'الباص',
                            value: trip?.bus?.plateNumber ?? '---')),
                  ],
                ),
              ],
            ),
          ),

          // Tear-off separator
          Row(
            children: [
              Container(
                width: 20,
                height: 20,
                margin: const EdgeInsets.only(left: -10),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
                ),
              ),
              Expanded(
                child: Divider(
                  height: 1,
                  color: isDark ? AppColors.slate700 : AppColors.borderLight,
                ),
              ),
              Container(
                width: 20,
                height: 20,
                margin: const EdgeInsets.only(right: -10),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
                ),
              ),
            ],
          ),

          // Action buttons
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                if (isUpcoming) ...[
                  Expanded(
                    child: GestureDetector(
                      onTap: () => setState(() => _selectedTicket = booking),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        decoration: BoxDecoration(
                          color: isDark ? const Color(0xFF111827) : AppColors.primary,
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Icon(Icons.qr_code_rounded,
                                color: Colors.white, size: 16),
                            const SizedBox(width: 6),
                            Text(
                              'عرض التذكرة',
                              style: GoogleFonts.tajawal(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: Colors.white,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: GestureDetector(
                      onTap: _processingId == booking.reservationId
                          ? null
                          : () => _cancelBooking(booking.reservationId),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        decoration: BoxDecoration(
                          color: Colors.transparent,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: isDark
                                ? AppColors.slate700
                                : AppColors.borderLight,
                          ),
                        ),
                        child: Text(
                          'إلغاء الحجز',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.tajawal(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                            color: AppColors.danger,
                          ),
                        ),
                      ),
                    ),
                  ),
                ] else
                  Expanded(
                    child: GestureDetector(
                      onTap: () => setState(() => _selectedTicket = booking),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        decoration: BoxDecoration(
                          color: isDark ? AppColors.slate700 : Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: isDark
                                ? AppColors.slate600
                                : AppColors.borderLight,
                          ),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.confirmation_number_rounded,
                                size: 16, color: isDark ? AppColors.textSecondaryDark : AppColors.textSecondaryLight),
                            const SizedBox(width: 6),
                            Text(
                              'التفاصيل',
                              style: GoogleFonts.tajawal(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: isDark
                                    ? AppColors.textSecondaryDark
                                    : AppColors.textSecondaryLight,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _infoBox({
    required bool isDark,
    required IconData icon,
    required String label,
    required String value,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isDark
            ? AppColors.slate900.withOpacity(0.5)
            : AppColors.backgroundLight,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon,
                  size: 12,
                  color: isDark
                      ? AppColors.textSecondaryDark
                      : AppColors.textSecondaryLight),
              const SizedBox(width: 4),
              Text(
                label,
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  color: isDark
                      ? AppColors.textSecondaryDark
                      : AppColors.textSecondaryLight,
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: GoogleFonts.tajawal(
              fontSize: 12,
              fontWeight: FontWeight.w900,
              color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
            ),
            textDirection: TextDirection.ltr,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }
}

extension _ColorSlate on AppColors {
  static const slate600 = Color(0xFF475569);
  static const slate900 = Color(0xFF0F172A);
}
