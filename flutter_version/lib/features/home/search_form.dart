import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/providers/providers.dart';
import '../../core/i18n/translations.dart';

// Cities list matching the original SearchForm.tsx options
const List<Map<String, String>> kCities = [
  {'id': 'khartoum', 'ar': 'الخرطوم', 'en': 'Khartoum'},
  {'id': 'port_sudan', 'ar': 'بورتسودان', 'en': 'Port Sudan'},
  {'id': 'omdurman', 'ar': 'أم درمان', 'en': 'Omdurman'},
  {'id': 'kassala', 'ar': 'كسلا', 'en': 'Kassala'},
  {'id': 'gedaref', 'ar': 'القضارف', 'en': 'Gedaref'},
  {'id': 'wad_madani', 'ar': 'ود مدني', 'en': 'Wad Medani'},
  {'id': 'atbara', 'ar': 'عطبرة', 'en': 'Atbara'},
  {'id': 'dongola', 'ar': 'دنقلا', 'en': 'Dongola'},
];

class SearchFormWidget extends StatefulWidget {
  final Future<void> Function(String from, String to, String date) onSearch;

  const SearchFormWidget({super.key, required this.onSearch});

  @override
  State<SearchFormWidget> createState() => _SearchFormWidgetState();
}

class _SearchFormWidgetState extends State<SearchFormWidget> {
  String _from = '';
  String _to = '';
  String _date = '';
  bool _loading = false;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localeProvider = context.watch<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);
    final isRtl = localeProvider.isArabic;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate800 : Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(
          color: isDark ? AppColors.slate700 : AppColors.borderLight,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.06),
            blurRadius: 20,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            i18n.t('home.searchTitle'),
            style: GoogleFonts.tajawal(
              fontSize: 18,
              fontWeight: FontWeight.w900,
              color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
            ),
          ),
          const SizedBox(height: 16),

          // From city
          _buildCityDropdown(
            isDark: isDark,
            label: i18n.t('home.from'),
            icon: Icons.radio_button_checked_rounded,
            iconColor: AppColors.primary,
            value: _from,
            onChanged: (v) => setState(() => _from = v ?? ''),
            i18n: i18n,
            isRtl: isRtl,
          ),

          // Swap separator
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Row(
              children: [
                Expanded(
                  child: Container(
                    height: 1,
                    color: isDark ? AppColors.slate700 : AppColors.borderLight,
                  ),
                ),
                GestureDetector(
                  onTap: () {
                    final tmp = _from;
                    setState(() {
                      _from = _to;
                      _to = tmp;
                    });
                  },
                  child: Container(
                    margin: const EdgeInsets.symmetric(horizontal: 12),
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: AppColors.primaryLight,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(
                      Icons.swap_vert_rounded,
                      color: AppColors.primary,
                      size: 20,
                    ),
                  ),
                ),
                Expanded(
                  child: Container(
                    height: 1,
                    color: isDark ? AppColors.slate700 : AppColors.borderLight,
                  ),
                ),
              ],
            ),
          ),

          // To city
          _buildCityDropdown(
            isDark: isDark,
            label: i18n.t('home.to'),
            icon: Icons.location_on_rounded,
            iconColor: AppColors.danger,
            value: _to,
            onChanged: (v) => setState(() => _to = v ?? ''),
            i18n: i18n,
            isRtl: isRtl,
          ),

          const SizedBox(height: 12),

          // Date picker
          GestureDetector(
            onTap: () async {
              final picked = await showDatePicker(
                context: context,
                initialDate: DateTime.now(),
                firstDate: DateTime.now(),
                lastDate: DateTime.now().add(const Duration(days: 90)),
                builder: (context, child) => Theme(
                  data: Theme.of(context).copyWith(
                    colorScheme: ColorScheme.fromSeed(
                      seedColor: AppColors.primary,
                      brightness: isDark ? Brightness.dark : Brightness.light,
                    ),
                  ),
                  child: child!,
                ),
              );
              if (picked != null) {
                setState(() {
                  _date = picked.toIso8601String().split('T')[0];
                });
              }
            },
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              decoration: BoxDecoration(
                color: isDark ? AppColors.slate900 : AppColors.backgroundLight,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: isDark ? AppColors.slate700 : AppColors.borderLight,
                ),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.calendar_today_rounded,
                    size: 20,
                    color: isDark
                        ? AppColors.textSecondaryDark
                        : AppColors.textSecondaryLight,
                  ),
                  const SizedBox(width: 12),
                  Text(
                    _date.isEmpty ? i18n.t('home.date') : _date,
                    style: GoogleFonts.tajawal(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: _date.isEmpty
                          ? (isDark
                              ? AppColors.textSecondaryDark
                              : AppColors.textSecondaryLight)
                          : (isDark
                              ? AppColors.textPrimaryDark
                              : AppColors.textPrimaryLight),
                    ),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 16),

          // Search button
          SizedBox(
            width: double.infinity,
            child: Container(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                gradient: const LinearGradient(
                  colors: [AppColors.primary, AppColors.primaryDark],
                ),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.primary.withOpacity(0.4),
                    blurRadius: 16,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: ElevatedButton.icon(
                onPressed: _loading
                    ? null
                    : () async {
                        if (_from.isEmpty || _to.isEmpty) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('اختر المدينتين')),
                          );
                          return;
                        }
                        setState(() => _loading = true);
                        await widget.onSearch(_from, _to, _date);
                        if (mounted) setState(() => _loading = false);
                      },
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.transparent,
                  shadowColor: Colors.transparent,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                  padding: const EdgeInsets.symmetric(vertical: 16),
                ),
                icon: _loading
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Icon(Icons.search_rounded,
                        color: Colors.white, size: 22),
                label: Text(
                  i18n.t('home.search'),
                  style: GoogleFonts.tajawal(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCityDropdown({
    required bool isDark,
    required String label,
    required IconData icon,
    required Color iconColor,
    required String value,
    required ValueChanged<String?> onChanged,
    required AppLocalizations i18n,
    required bool isRtl,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : AppColors.backgroundLight,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: isDark ? AppColors.slate700 : AppColors.borderLight,
        ),
      ),
      child: Row(
        children: [
          Icon(icon, size: 20, color: iconColor),
          const SizedBox(width: 12),
          Expanded(
            child: DropdownButtonHideUnderline(
              child: DropdownButton<String>(
                value: value.isEmpty ? null : value,
                hint: Text(
                  label,
                  style: GoogleFonts.tajawal(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: isDark
                        ? AppColors.textSecondaryDark
                        : AppColors.textSecondaryLight,
                  ),
                ),
                isExpanded: true,
                dropdownColor:
                    isDark ? AppColors.slate800 : Colors.white,
                style: GoogleFonts.tajawal(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: isDark
                      ? AppColors.textPrimaryDark
                      : AppColors.textPrimaryLight,
                ),
                items: kCities.map((city) {
                  return DropdownMenuItem<String>(
                    value: city['id'],
                    child: Text(
                      isRtl ? city['ar']! : city['en']!,
                    ),
                  );
                }).toList(),
                onChanged: onChanged,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
