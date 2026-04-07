import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppColors {
  // Primary palette - matches tailwind primary: '#8B5CF6'
  static const Color primary = Color(0xFF8B5CF6);
  static const Color primaryDark = Color(0xFF7C3AED);
  static const Color primaryLight = Color(0xFFEDE9FE);

  // Secondary - matches tailwind secondary: '#10B981'
  static const Color secondary = Color(0xFF10B981);

  // Accent - matches tailwind accent: '#F59E0B'
  static const Color accent = Color(0xFFF59E0B);

  // Danger - matches tailwind danger: '#EF4444'
  static const Color danger = Color(0xFFEF4444);

  // Backgrounds
  static const Color backgroundLight = Color(0xFFF3F4F6);
  static const Color backgroundDark = Color(0xFF020617); // slate-950

  // Surface
  static const Color surfaceLight = Colors.white;
  static const Color surfaceDark = Color(0xFF1E293B); // slate-800

  // Card background dark
  static const Color cardDark = Color(0xFF1E293B);
  static const Color cardLight = Colors.white;

  // Text
  static const Color textPrimaryLight = Color(0xFF111827); // gray-900
  static const Color textPrimaryDark = Colors.white;
  static const Color textSecondaryLight = Color(0xFF6B7280); // gray-500
  static const Color textSecondaryDark = Color(0xFF9CA3AF); // gray-400

  // Purple shades
  static const Color purple900 = Color(0xFF4C1D95);
  static const Color purple800 = Color(0xFF5B21B6);
  static const Color purple700 = Color(0xFF6D28D9);
  static const Color purple400 = Color(0xFFA78BFA);
  static const Color purple300 = Color(0xFFC4B5FD);

  // Emerald for success
  static const Color emerald500 = Color(0xFF10B981);
  static const Color emerald600 = Color(0xFF059669);

  // Border colors
  static const Color borderLight = Color(0xFFE5E7EB); // gray-200
  static const Color borderDark = Color(0xFF334155); // slate-700

  // Slate shades for dark mode
  static const Color slate600 = Color(0xFF475569);
  static const Color slate700 = Color(0xFF334155);
  static const Color slate800 = Color(0xFF1E293B);
  static const Color slate900 = Color(0xFF0F172A);
  static const Color slate950 = Color(0xFF020617);
}

class AppTheme {
  static ThemeData get light {
    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: AppColors.primary,
        brightness: Brightness.light,
        primary: AppColors.primary,
        secondary: AppColors.secondary,
        surface: AppColors.surfaceLight,
        error: AppColors.danger,
      ),
      scaffoldBackgroundColor: AppColors.backgroundLight,
      textTheme: _buildTextTheme(Brightness.light),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: IconThemeData(color: AppColors.textPrimaryLight),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 24),
          textStyle: GoogleFonts.tajawal(
            fontSize: 16,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.backgroundLight,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.borderLight),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.borderLight),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.primary, width: 2),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      ),
      cardTheme: CardThemeData(
        color: AppColors.cardLight,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
        ),
        elevation: 0,
      ),
    );
  }

  static ThemeData get dark {
    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: AppColors.primary,
        brightness: Brightness.dark,
        primary: AppColors.primary,
        secondary: AppColors.secondary,
        surface: AppColors.surfaceDark,
        error: AppColors.danger,
      ),
      scaffoldBackgroundColor: AppColors.backgroundDark,
      textTheme: _buildTextTheme(Brightness.dark),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: IconThemeData(color: AppColors.textPrimaryDark),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 24),
          textStyle: GoogleFonts.tajawal(
            fontSize: 16,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.slate800,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: AppColors.slate700),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: AppColors.slate700),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.primary, width: 2),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        hintStyle: const TextStyle(color: AppColors.textSecondaryDark),
        labelStyle: const TextStyle(color: AppColors.textSecondaryDark),
      ),
      cardTheme: CardThemeData(
        color: AppColors.cardDark,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
        ),
        elevation: 0,
      ),
    );
  }

  static TextTheme _buildTextTheme(Brightness brightness) {
    final Color textColor = brightness == Brightness.light
        ? AppColors.textPrimaryLight
        : AppColors.textPrimaryDark;
    final Color secondaryColor = brightness == Brightness.light
        ? AppColors.textSecondaryLight
        : AppColors.textSecondaryDark;

    return TextTheme(
      displayLarge: GoogleFonts.tajawal(
        fontSize: 48, fontWeight: FontWeight.w900, color: textColor,
      ),
      displayMedium: GoogleFonts.tajawal(
        fontSize: 36, fontWeight: FontWeight.w900, color: textColor,
      ),
      headlineLarge: GoogleFonts.tajawal(
        fontSize: 30, fontWeight: FontWeight.w900, color: textColor,
      ),
      headlineMedium: GoogleFonts.tajawal(
        fontSize: 24, fontWeight: FontWeight.w800, color: textColor,
      ),
      headlineSmall: GoogleFonts.tajawal(
        fontSize: 20, fontWeight: FontWeight.w700, color: textColor,
      ),
      titleLarge: GoogleFonts.tajawal(
        fontSize: 18, fontWeight: FontWeight.w700, color: textColor,
      ),
      titleMedium: GoogleFonts.tajawal(
        fontSize: 16, fontWeight: FontWeight.w600, color: textColor,
      ),
      bodyLarge: GoogleFonts.tajawal(
        fontSize: 16, fontWeight: FontWeight.w500, color: textColor,
      ),
      bodyMedium: GoogleFonts.tajawal(
        fontSize: 14, fontWeight: FontWeight.w500, color: secondaryColor,
      ),
      bodySmall: GoogleFonts.tajawal(
        fontSize: 12, fontWeight: FontWeight.w500, color: secondaryColor,
      ),
      labelLarge: GoogleFonts.tajawal(
        fontSize: 14, fontWeight: FontWeight.w700, color: textColor,
      ),
    );
  }
}
