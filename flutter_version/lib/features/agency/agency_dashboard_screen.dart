import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/providers/providers.dart';
import '../../core/services/api_service.dart';
import '../../shared/widgets/common_widgets.dart';

class AgencyDashboardScreen extends StatefulWidget {
  const AgencyDashboardScreen({super.key});

  @override
  State<AgencyDashboardScreen> createState() => _AgencyDashboardScreenState();
}

class _AgencyDashboardScreenState extends State<AgencyDashboardScreen> {
  int _activeTab = 0; // 0: Operations, 1: Counter, 2: Manifest
  
  Map<String, dynamic> _stats = {};
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _loading = true);
    try {
      final stats = await ApiService.getAgencyStats();
      if (mounted) {
        setState(() {
          _stats = stats;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _loading = false);
        showToast(context, 'حدث خطأ في جلب بيانات الوكالة', 'error');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localeProvider = context.watch<LocaleProvider>();
    final isRtl = localeProvider.isArabic;
    final themeProvider = context.watch<ThemeProvider>();
    
    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
        appBar: AppBar(
          automaticallyImplyLeading: false,
          elevation: 0,
          title: Row(
            children: [
              const Icon(Icons.business_rounded, color: AppColors.primary, size: 28),
              const SizedBox(width: 8),
              Text(
                'لوحة الوكالة',
                style: TextStyle(
                  fontWeight: FontWeight.w900,
                  color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight,
                ),
              ),
            ],
          ),
          actions: [
            IconButton(
              icon: Icon(isDark ? Icons.wb_sunny_rounded : Icons.dark_mode_rounded),
              color: isDark ? Colors.yellow : AppColors.textSecondaryLight,
              onPressed: () => themeProvider.toggleTheme(),
            ),
            IconButton(
              icon: const Icon(Icons.logout_rounded, color: AppColors.danger),
              onPressed: () async {
                await context.read<AuthProvider>().logout();
                if (mounted) Navigator.pushReplacementNamed(context, '/auth');
              },
            ),
          ],
        ),
        bottomNavigationBar: _buildBottomNav(isDark),
        body: _loading 
            ? const Center(child: CircularProgressIndicator(color: AppColors.primary))
            : _buildBody(isDark),
      ),
    );
  }

  Widget _buildBottomNav(bool isDark) {
    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate800 : Colors.white,
        border: Border(top: BorderSide(color: isDark ? AppColors.slate700 : AppColors.borderLight)),
      ),
      child: BottomNavigationBar(
        currentIndex: _activeTab,
        onTap: (i) => setState(() => _activeTab = i),
        backgroundColor: Colors.transparent,
        elevation: 0,
        selectedItemColor: AppColors.primary,
        unselectedItemColor: isDark ? AppColors.textSecondaryDark : AppColors.textSecondaryLight,
        selectedLabelStyle: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
        unselectedLabelStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 11),
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.dashboard_rounded), label: 'العمليات (Operations)'),
          BottomNavigationBarItem(icon: Icon(Icons.point_of_sale_rounded), label: 'الكاونتر (Counter)'),
          BottomNavigationBarItem(icon: Icon(Icons.list_alt_rounded), label: 'المانيفست (Manifest)'),
        ],
      ),
    );
  }

  Widget _buildBody(bool isDark) {
    // This is a placeholder since the detailed React components for these take up hundreds of lines.
    // They will be built incrementally based on user's exact feature priority.
    switch (_activeTab) {
      case 1:
        return Center(child: Text('شاشة مبيعات الكاونتر', style: TextStyle(color: isDark ? Colors.white : Colors.black)));
      case 2:
        return Center(child: Text('شاشة المانيفست للرحلات', style: TextStyle(color: isDark ? Colors.white : Colors.black)));
      default:
        return _buildOperationsTab(isDark);
    }
  }

  Widget _buildOperationsTab(bool isDark) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('مرحباً بك في إدارة العمليات', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: isDark ? Colors.white : Colors.black)),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(child: _buildStatCard('إجمالي الأرباح', '${_stats['totalRevenue'] ?? 0} ج', Icons.account_balance_wallet, AppColors.emerald500, isDark)),
            const SizedBox(width: 12),
            Expanded(child: _buildStatCard('مبيعات اليوم', '${_stats['todaySales'] ?? 0} ج', Icons.auto_graph, Colors.blue, isDark)),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _buildStatCard('المركبات', '${_stats['totalBuses'] ?? 0}', Icons.directions_bus, AppColors.primary, isDark)),
            const SizedBox(width: 12),
            Expanded(child: _buildStatCard('الرحلات النشطة', '${_stats['activeTrips'] ?? 0}', Icons.route, Colors.orange, isDark)),
          ],
        ),
        const SizedBox(height: 32),
        AppButton(
          label: 'إضافة رحلة جديدة',
          onPressed: () {
            showToast(context, 'قريباً', 'info');
          },
        )
      ],
    );
  }

  Widget _buildStatCard(String title, String val, IconData icon, Color color, bool isDark) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate800 : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: isDark ? AppColors.slate700 : AppColors.borderLight),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color, size: 28),
          const SizedBox(height: 12),
          Text(title, style: TextStyle(fontSize: 12, color: isDark ? AppColors.textSecondaryDark : AppColors.textSecondaryLight)),
          Text(val, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: isDark ? AppColors.textPrimaryDark : AppColors.textPrimaryLight)),
        ],
      ),
    );
  }
}
