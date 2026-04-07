import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/models/models.dart';
import '../../core/providers/providers.dart';
import '../../core/i18n/translations.dart';
import '../../core/services/api_service.dart';
import '../../shared/widgets/common_widgets.dart';

// ============================================================
// SeatMapScreen - mirrors SeatMap.tsx
// Interactive seat selection grid
// ============================================================
class SeatMapScreen extends StatefulWidget {
  final TripModel trip;
  final ValueChanged<List<int>> onConfirm;
  final VoidCallback onBack;

  const SeatMapScreen({
    super.key,
    required this.trip,
    required this.onConfirm,
    required this.onBack,
  });

  @override
  State<SeatMapScreen> createState() => _SeatMapScreenState();
}

class _SeatMapScreenState extends State<SeatMapScreen> {
  List<int> _takenSeats = [];
  List<int> _selectedSeats = [];
  bool _loading = true;
  int _capacity = 45;

  @override
  void initState() {
    super.initState();
    _loadTakenSeats();
    _capacity = widget.trip.bus?.capacity ?? 45;
  }

  Future<void> _loadTakenSeats() async {
    try {
      final taken = await ApiService.getTakenSeats(widget.trip.tripId);
      if (mounted) setState(() => _takenSeats = taken);
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _toggleSeat(int seatNumber) {
    if (_takenSeats.contains(seatNumber)) return;
    setState(() {
      if (_selectedSeats.contains(seatNumber)) {
        _selectedSeats.remove(seatNumber);
      } else {
        if (_selectedSeats.length >= 6) {
          // Max 6 seats like original
          return;
        }
        _selectedSeats.add(seatNumber);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localeProvider = context.watch<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);

    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      body: SafeArea(
        child: Column(
          children: [
            // Header
            Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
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
                          color: isDark ? AppColors.slate700 : AppColors.borderLight,
                        ),
                      ),
                      child: Icon(
                        Icons.arrow_back_rounded,
                        color: isDark
                            ? AppColors.textSecondaryDark
                            : AppColors.textSecondaryLight,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    i18n.t('trips.selectSeats'),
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

            // Legend
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  _legendItem(AppColors.backgroundLight, 'متاح', isDark),
                  const SizedBox(width: 16),
                  _legendItem(AppColors.primary, 'مختار', isDark),
                  const SizedBox(width: 16),
                  _legendItem(
                      isDark ? AppColors.slate700 : const Color(0xFFE5E7EB),
                      'محجوز',
                      isDark),
                ],
              ),
            ),

            // Seat grid
            Expanded(
              child: _loading
                  ? const Center(
                      child: CircularProgressIndicator(color: AppColors.primary))
                  : Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Column(
                        children: [
                          // Bus front indicator
                          Container(
                            margin: const EdgeInsets.only(bottom: 16),
                            padding: const EdgeInsets.symmetric(
                                horizontal: 16, vertical: 8),
                            decoration: BoxDecoration(
                              color: isDark
                                  ? AppColors.slate800
                                  : AppColors.backgroundLight,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: isDark
                                    ? AppColors.slate700
                                    : AppColors.borderLight,
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.directions_bus_rounded,
                                    size: 16, color: AppColors.primary),
                                const SizedBox(width: 6),
                                Text(
                                  'مقدمة الحافلة',
                                  style: GoogleFonts.tajawal(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    color: isDark
                                        ? AppColors.textSecondaryDark
                                        : AppColors.textSecondaryLight,
                                  ),
                                ),
                              ],
                            ),
                          ),

                          // Seat grid - 4 columns (2+aisle+2 like original)
                          Expanded(
                            child: GridView.builder(
                              gridDelegate:
                                  const SliverGridDelegateWithFixedCrossAxisCount(
                                crossAxisCount: 5,
                                mainAxisSpacing: 8,
                                crossAxisSpacing: 8,
                              ),
                              itemCount: _capacity,
                              itemBuilder: (context, index) {
                                final seat = index + 1;
                                final isTaken = _takenSeats.contains(seat);
                                final isSelected = _selectedSeats.contains(seat);

                                // Aisle column (index 2 in each row of 5)
                                if (index % 5 == 2) {
                                  return const SizedBox();
                                }

                                return GestureDetector(
                                  onTap: () => _toggleSeat(seat),
                                  child: AnimatedContainer(
                                    duration: const Duration(milliseconds: 150),
                                    decoration: BoxDecoration(
                                      color: isTaken
                                          ? (isDark
                                              ? AppColors.slate700
                                              : const Color(0xFFE5E7EB))
                                          : isSelected
                                              ? AppColors.primary
                                              : (isDark
                                                  ? AppColors.slate800
                                                  : Colors.white),
                                      borderRadius: BorderRadius.circular(10),
                                      border: Border.all(
                                        color: isSelected
                                            ? AppColors.primaryDark
                                            : isTaken
                                                ? Colors.transparent
                                                : (isDark
                                                    ? AppColors.slate700
                                                    : AppColors.borderLight),
                                        width: isSelected ? 2 : 1,
                                      ),
                                      boxShadow: isSelected
                                          ? [
                                              BoxShadow(
                                                color: AppColors.primary
                                                    .withOpacity(0.3),
                                                blurRadius: 8,
                                              )
                                            ]
                                          : null,
                                    ),
                                    child: Center(
                                      child: Text(
                                        '$seat',
                                        style: GoogleFonts.tajawal(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w700,
                                          color: isTaken
                                              ? (isDark
                                                  ? AppColors.slate600
                                                  : AppColors.textSecondaryLight)
                                              : isSelected
                                                  ? Colors.white
                                                  : (isDark
                                                      ? AppColors.textSecondaryDark
                                                      : AppColors.textSecondaryLight),
                                        ),
                                      ),
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                        ],
                      ),
                    ),
            ),

            // Bottom bar
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: isDark ? AppColors.slate800 : Colors.white,
                border: Border(
                  top: BorderSide(
                    color: isDark ? AppColors.slate700 : AppColors.borderLight,
                  ),
                ),
              ),
              child: Column(
                children: [
                  if (_selectedSeats.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Text(
                        'المقاعد المختارة: ${_selectedSeats.join(', ')}',
                        style: GoogleFonts.tajawal(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                          color: AppColors.primary,
                        ),
                      ),
                    ),
                  AppButton(
                    label: _selectedSeats.isEmpty
                        ? 'اختر مقعداً على الأقل'
                        : 'تأكيد (${_selectedSeats.length} مقاعد)',
                    onPressed: _selectedSeats.isEmpty
                        ? null
                        : () => widget.onConfirm(_selectedSeats),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _legendItem(Color color, String label, bool isDark) {
    return Row(
      children: [
        Container(
          width: 20,
          height: 20,
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(6),
            border: Border.all(
              color: isDark ? AppColors.slate700 : AppColors.borderLight,
            ),
          ),
        ),
        const SizedBox(width: 6),
        Text(
          label,
          style: GoogleFonts.tajawal(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: isDark
                ? AppColors.textSecondaryDark
                : AppColors.textSecondaryLight,
          ),
        ),
      ],
    );
  }
}

// For color reference
extension on AppColors {
  static const slate600 = Color(0xFF475569);
}
