import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme/app_theme.dart';
import '../core/providers/providers.dart';
import '../features/startup/splash_screen.dart';
import '../features/startup/maintenance_screen.dart';
import '../features/auth/login_screen.dart';
import '../features/admin/admin_dashboard_screen.dart';
import '../features/agency/agency_dashboard_screen.dart';
import '../core/services/api_service.dart';
import 'main_shell.dart';

// ============================================================
// AppRouter - top-level routing, mirrors AppRouter.tsx logic
// Handles: Splash → Auth → Home (based on auth state)
// ============================================================
class AppRouter extends StatefulWidget {
  const AppRouter({super.key});

  @override
  State<AppRouter> createState() => _AppRouterState();
}

class _AppRouterState extends State<AppRouter> {
  bool _showSplash = true;
  bool _isCheckingMaintenance = true;
  bool _isMaintenanceMode = false;

  @override
  void initState() {
    super.initState();
    _checkMaintenance();
  }

  Future<void> _checkMaintenance() async {
    setState(() => _isCheckingMaintenance = true);
    try {
      final status = await ApiService.getMaintenanceStatus();
      if (mounted) {
        setState(() {
          _isMaintenanceMode = status?['maintenanceMode'] == true;
          _isCheckingMaintenance = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isCheckingMaintenance = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_showSplash) {
      return SplashScreen(
        onComplete: () => setState(() => _showSplash = false),
      );
    }

    final authProvider = context.watch<AuthProvider>();

    // Still loading auth state or checking maintenance
    if (authProvider.isLoading || _isCheckingMaintenance) {
      return _loadingScreen();
    }

    if (_isMaintenanceMode && !(authProvider.user?.isAdmin ?? false)) {
      return MaintenanceScreen(onRetry: _checkMaintenance);
    }

    // Route based on auth
    if (!authProvider.isAuthenticated) {
      return const LoginScreen();
    }

    final String? role = authProvider.user?.role;
    if (role == 'admin') {
      return const AdminDashboardScreen();
    } else if (role == 'agency_manager' || role == 'agency_employee') {
      return const AgencyDashboardScreen();
    }

    // Logged in normal user - show main shell
    return const MainShell();
  }

  Widget _loadingScreen() {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      body: const Center(
        child: CircularProgressIndicator(color: AppColors.primary),
      ),
    );
  }
}
