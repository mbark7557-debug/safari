import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'core/theme/app_theme.dart';
import 'core/providers/providers.dart';
import 'navigation/app_router.dart';
import 'features/auth/login_screen.dart';
import 'navigation/main_shell.dart';

// ============================================================
// main.dart - Entry point
// Mirrors the App component wrapper structure from App.tsx:
//   ThemeProvider > LanguageProvider > AuthProvider > AppRouter
// ============================================================
void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Lock to portrait mode for mobile (consistent with original mobile app)
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  // Set system UI overlay style
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    statusBarIconBrightness: Brightness.dark,
  ));

  runApp(const SafarApp());
}

class SafarApp extends StatelessWidget {
  const SafarApp({super.key});

  @override
  Widget build(BuildContext context) {
    // Mirrors the Provider chain in App.tsx:
    // ThemeProvider > LanguageProvider > ToastProvider > AuthProvider
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => ThemeProvider()),
        ChangeNotifierProvider(create: (_) => LocaleProvider()),
        ChangeNotifierProvider(create: (_) => AuthProvider()),
      ],
      child: const _AppWithTheme(),
    );
  }
}

class _AppWithTheme extends StatelessWidget {
  const _AppWithTheme();

  @override
  Widget build(BuildContext context) {
    final themeProvider = context.watch<ThemeProvider>();
    final localeProvider = context.watch<LocaleProvider>();

    return MaterialApp(
      title: 'سفرك',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: themeProvider.themeMode,
      locale: localeProvider.locale,
      // RTL support for Arabic
      builder: (context, child) {
        return Directionality(
          textDirection: localeProvider.isArabic
              ? TextDirection.rtl
              : TextDirection.ltr,
          child: child!,
        );
      },
      // Named routes for auth/home navigation
      routes: {
        '/auth': (_) => const LoginScreen(),
        '/home': (_) => const MainShell(),
        '/dashboard': (_) => const _DashboardPlaceholder(),
      },
      home: const AppRouter(),
    );
  }
}

// Placeholder for dashboard (admin/manager screens)
class _DashboardPlaceholder extends StatelessWidget {
  const _DashboardPlaceholder();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.dashboard_rounded,
                size: 64, color: AppColors.primary),
            const SizedBox(height: 16),
            Text(
              'لوحة التحكم',
              style: TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.w900,
                color: AppColors.textPrimaryLight,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'قريباً...',
              style: TextStyle(color: AppColors.textSecondaryLight),
            ),
          ],
        ),
      ),
    );
  }
}


