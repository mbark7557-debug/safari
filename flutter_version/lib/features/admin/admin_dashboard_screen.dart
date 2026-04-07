import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/providers/providers.dart';
import '../../core/services/api_service.dart';
import '../../core/i18n/translations.dart';
import '../../shared/widgets/common_widgets.dart';

class AdminDashboardScreen extends StatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen> {
  int _activeTab = 0; // 0: Overview, 1: Agencies, 2: Payments
  
  Map<String, dynamic> _stats = {};
  List<dynamic> _agencies = [];
  List<dynamic> _pendingPayments = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _loading = true);
    try {
      final stats = await ApiService.getSystemStats();
      final agencies = await ApiService.getAgencies();
      final payments = await ApiService.getPendingReceipts();

      if (mounted) {
        setState(() {
          _stats = stats;
          _agencies = agencies;
          _pendingPayments = payments;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _loading = false);
        showToast(context, 'حدث خطأ في جلب بيانات الإدارة', 'error');
      }
    }
  }

  Future<void> _toggleAgencyStatus(String id) async {
    try {
      await ApiService.toggleAgencyStatus(id);
      showToast(context, 'تم تغيير الحالة بنجاح', 'success');
      _loadData();
    } catch (_) {
      showToast(context, 'فشل تغيير الحالة', 'error');
    }
  }

  Future<void> _approvePayment(String id) async {
    try {
      await ApiService.approveReceipt(id);
      showToast(context, 'تم تأكيد الإيصال والموافقة', 'success');
      _loadData();
    } catch (_) {
      showToast(context, 'فشل تأكيد الدفع', 'error');
    }
  }

  Future<void> _rejectPayment(String id) async {
    try {
      await ApiService.rejectReceipt(id, 'مرفوض من الإدارة');
      showToast(context, 'تم الرفض وإلغاء الحجز', 'success');
      _loadData();
    } catch (_) {
      showToast(context, 'فشل رفض الدفع', 'error');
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
              const Icon(Icons.shield_rounded, color: AppColors.primary, size: 28),
              const SizedBox(width: 8),
              Text(
                'لوحة الإدارة',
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
        items: [
          const BottomNavigationBarItem(icon: Icon(Icons.show_chart_rounded), label: 'نظرة عامة'),
          const BottomNavigationBarItem(icon: Icon(Icons.storefront_rounded), label: 'الوكالات'),
          BottomNavigationBarItem(
            icon: Stack(
              children: [
                const Icon(Icons.receipt_rounded),
                if (_pendingPayments.isNotEmpty)
                  Positioned(
                    right: 0, top: 0,
                    child: Container(
                      padding: const EdgeInsets.all(2),
                      decoration: const BoxDecoration(color: AppColors.danger, shape: BoxShape.circle),
                      constraints: const BoxConstraints(minWidth: 10, minHeight: 10),
                    ),
                  ),
              ],
            ),
            label: 'الدفعات',
          ),
        ],
      ),
    );
  }

  Widget _buildBody(bool isDark) {
    switch (_activeTab) {
      case 1:
        return _buildAgenciesTab(isDark);
      case 2:
        return _buildPaymentsTab(isDark);
      default:
        return _buildOverviewTab(isDark);
    }
  }

  Widget _buildOverviewTab(bool isDark) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          children: [
            Expanded(child: _buildStatCard('إجمالي الأرباح', '${_stats['totalPlatformRevenue'] ?? 0} ج', Icons.account_balance_wallet, AppColors.emerald500, isDark)),
            const SizedBox(width: 12),
            Expanded(child: _buildStatCard('المبيعات', '${_stats['totalSales'] ?? 0} ج', Icons.trending_up, Colors.blue, isDark)),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(child: _buildStatCard('الوكالات', '${_stats['totalAgencies'] ?? 0}', Icons.storefront, AppColors.primary, isDark)),
            const SizedBox(width: 12),
            Expanded(child: _buildStatCard('الحجوزات', '${_stats['totalBookings'] ?? 0}', Icons.confirmation_number, Colors.orange, isDark)),
          ],
        ),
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

  Widget _buildAgenciesTab(bool isDark) {
    if (_agencies.isEmpty) return const Center(child: Text('لا توجد وكالات مسجلة'));
    
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _agencies.length,
      separatorBuilder: (_,__) => const SizedBox(height: 12),
      itemBuilder: (context, i) {
        final ag = _agencies[i];
        final isSuspended = ag['status'] == 'suspended';
        return Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: isDark ? AppColors.slate800 : Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: isDark ? AppColors.slate700 : AppColors.borderLight),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(ag['name'] ?? '', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: isDark ? Colors.white : Colors.black)),
                    const SizedBox(height: 4),
                    Text(ag['contact_person'] ?? '', style: const TextStyle(fontSize: 12, color: AppColors.textSecondaryLight)),
                  ],
                ),
              ),
              IconButton(
                icon: Icon(isSuspended ? Icons.lock : Icons.lock_open, color: isSuspended ? AppColors.danger : AppColors.emerald500),
                onPressed: () => _toggleAgencyStatus(ag['id'] ?? ag['agency_id']),
              )
            ],
          ),
        );
      },
    );
  }

  Widget _buildPaymentsTab(bool isDark) {
    if (_pendingPayments.isEmpty) return const Center(child: Text('لا توجد دفعات معلقة للمراجعة'));

    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _pendingPayments.length,
      separatorBuilder: (_,__) => const SizedBox(height: 12),
      itemBuilder: (context, i) {
        final p = _pendingPayments[i];
        final resId = p['reservationId'] ?? '';
        final shortId = resId.length > 6 ? resId.substring(resId.length - 6) : resId;
        
        return Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: isDark ? AppColors.slate800 : Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppColors.accent.withOpacity(0.5)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('حجز #$shortId', style: TextStyle(fontWeight: FontWeight.bold, color: isDark ? Colors.white : Colors.black)),
                  const Chip(label: Text('بانتظار الموافقة', style: TextStyle(fontSize: 10, color: Colors.white)), backgroundColor: AppColors.accent),
                ],
              ),
              const SizedBox(height: 12),
              if (p['receiptUrl'] != null)
                Container(
                  height: 150,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(12),
                    image: DecorationImage(
                      image: NetworkImage('http://localhost:4000${p['receiptUrl']}'),
                      fit: BoxFit.cover,
                    ),
                  ),
                ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: AppButton(
                      label: 'رفض',
                      isOutline: true,
                      onPressed: () => _rejectPayment(p['id']),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: AppButton(
                      label: 'اعتماد',
                      onPressed: () => _approvePayment(p['id']),
                    ),
                  ),
                ],
              )
            ],
          ),
        );
      },
    );
  }
}
