import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_theme.dart';
import '../../shared/widgets/common_widgets.dart';

// ============================================================
// MaintenanceScreen - mirrors MaintenanceScreen.tsx
// Full-screen overlay shown when backend is in maintenance mode
// ============================================================
class MaintenanceScreen extends StatelessWidget {
  final VoidCallback onRetry;

  const MaintenanceScreen({super.key, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? AppColors.slate900 : const Color(0xFFF9FAFB),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Spacer(),

              // Pulsing shield icon
              TweenAnimationBuilder<double>(
                tween: Tween(begin: 0.9, end: 1.0),
                duration: const Duration(seconds: 2),
                curve: Curves.easeInOut,
                builder: (context, scale, child) => Transform.scale(
                  scale: scale,
                  child: child,
                ),
                child: Container(
                  width: 96,
                  height: 96,
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF78350F).withOpacity(0.3)
                        : const Color(0xFFFEF3C7),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.shield_rounded,
                    size: 48,
                    color: isDark
                        ? const Color(0xFFF59E0B)
                        : const Color(0xFFD97706),
                  ),
                ),
              ),

              const SizedBox(height: 24),

              Text(
                'نمط الصيانة',
                style: GoogleFonts.tajawal(
                  fontSize: 30,
                  fontWeight: FontWeight.w900,
                  color: isDark
                      ? AppColors.textPrimaryDark
                      : AppColors.textPrimaryLight,
                ),
              ),

              const SizedBox(height: 16),

              Text(
                'نحن نقوم ببعض التحسينات حالياً لخدمتكم بشكل أفضل.\nسنعود قريباً جداً!',
                textAlign: TextAlign.center,
                style: GoogleFonts.tajawal(
                  fontSize: 16,
                  fontWeight: FontWeight.w500,
                  color: isDark
                      ? AppColors.textSecondaryDark
                      : AppColors.textSecondaryLight,
                  height: 1.6,
                ),
              ),

              const SizedBox(height: 32),

              AppButton(
                label: 'إعادة المحاولة',
                onPressed: onRetry,
                icon: const Icon(Icons.refresh_rounded,
                    color: Colors.white, size: 20),
                width: 200,
              ),

              const Spacer(),

              Text(
                'Safarak System © ${DateTime.now().year}',
                style: GoogleFonts.tajawal(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: isDark
                      ? const Color(0xFF475569)
                      : AppColors.textSecondaryLight,
                ),
              ),

              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
