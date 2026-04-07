import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/providers/providers.dart';
import '../../core/models/models.dart';
import '../../core/services/api_service.dart';
import '../../core/i18n/translations.dart';
import '../../shared/widgets/common_widgets.dart';
import '../home/search_form.dart';
import '../home/trip_card.dart';
import '../home/seat_map.dart';
import '../home/payment_screen.dart';
import '../home/ticket_screen.dart';
import '../../shared/widgets/notifications_panel.dart';

// ============================================================
// HomeScreen - mirrors Home.tsx (HomeView)
// Manages the 5 steps: search → results → seats → payment → ticket
// ============================================================
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  // Step state - mirrors URL search params step in original
  String _step = 'search'; // 'search'|'results'|'seats'|'payment'|'ticket'
  List<TripModel> _searchResults = [];
  bool _loading = false;
  TripModel? _selectedTrip;
  List<int> _selectedSeats = [];
  bool _paymentProcessing = false;
  String _finalBookingId = '';
  int _unreadCount = 0;
  bool _showNotifications = false;

  @override
  void initState() {
    super.initState();
    _fetchUnread();
  }

  Future<void> _fetchUnread() async {
    try {
      final count = await ApiService.getUnreadCount();
      if (mounted) setState(() => _unreadCount = count);
    } catch (_) {}
  }

  Future<void> _handleSearch(
      String from, String to, String date) async {
    if (from == to) {
      showToast(context, AppLocalizations('ar').t('toast.sameCity'), 'error');
      return;
    }
    setState(() {
      _loading = true;
      _step = 'results';
    });
    try {
      final results = await ApiService.getTrips(
        origin: from,
        destination: to,
      );
      List<TripModel> filtered = results;
      if (date.isNotEmpty) {
        filtered = results.where((t) {
          final tripDate =
              DateTime.parse(t.departureTime).toIso8601String().split('T')[0];
          return tripDate == date;
        }).toList();
      }
      setState(() => _searchResults = filtered);
    } catch (_) {
      showToast(context, AppLocalizations('ar').t('toast.searchFailed'), 'error');
      setState(() => _searchResults = []);
    } finally {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final themeProvider = context.watch<ThemeProvider>();
    final user = context.watch<AuthProvider>().user!;
    final localeProvider = context.watch<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);
    final isRtl = localeProvider.isArabic;

    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
        body: Stack(
          children: [
            SafeArea(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 300),
                child: _buildStep(context, isDark, user, themeProvider, i18n),
              ),
            ),
            NotificationsPanel(
              isOpen: _showNotifications,
              onClose: () => setState(() => _showNotifications = false),
              userId: user.userId,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStep(BuildContext context, bool isDark, UserModel user,
      ThemeProvider themeProvider, AppLocalizations i18n) {
    switch (_step) {
      case 'results':
        return _buildResults(context, isDark, i18n);
      case 'seats':
        return SeatMapScreen(
          trip: _selectedTrip!,
          onConfirm: (seats) {
            setState(() {
              _selectedSeats = seats;
              _step = 'payment';
            });
          },
          onBack: () => setState(() => _step = 'results'),
        );
      case 'payment':
        return PaymentScreen(
          trip: _selectedTrip!,
          selectedSeats: _selectedSeats,
          onConfirm: _handlePayment,
          onBack: () => setState(() => _step = 'seats'),
          isProcessing: _paymentProcessing,
        );
      case 'ticket':
        return TicketScreen(
          trip: _selectedTrip!,
          seats: _selectedSeats,
          passengerName: user.fullName,
          reservationId: _finalBookingId,
          onBackHome: () => setState(() {
            _selectedTrip = null;
            _step = 'search';
          }),
        );
      default:
        return _buildSearch(context, isDark, user, themeProvider, i18n);
    }
  }

  Widget _buildSearch(BuildContext context, bool isDark, UserModel user,
      ThemeProvider themeProvider, AppLocalizations i18n) {
    return SingleChildScrollView(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SizedBox(height: 8),

          // Header row - mirrors StickyHeader in original
          Row(
            children: [
              // Avatar + name
              Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: isDark ? AppColors.slate700 : Colors.white,
                        width: 2,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.primary.withOpacity(0.15),
                          blurRadius: 8,
                        ),
                      ],
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: user.profilePicture != null
                        ? Image.network(user.profilePicture!, fit: BoxFit.cover)
                        : Container(
                            color: AppColors.primary,
                            child: Center(
                              child: Text(
                                user.fullName.isNotEmpty
                                    ? user.fullName[0].toUpperCase()
                                    : 'U',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w800,
                                  fontSize: 18,
                                ),
                              ),
                            ),
                          ),
                  ),
                  const SizedBox(width: 12),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${i18n.t('common.welcome')}، ${user.fullName.split(' ').first} 👋',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: isDark
                              ? AppColors.textPrimaryDark
                              : AppColors.textPrimaryLight,
                        ),
                      ),
                      Text(
                        user.email,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: isDark
                              ? AppColors.textSecondaryDark
                              : AppColors.textSecondaryLight,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              const Spacer(),
              // Action buttons - theme/notifications/logout
              Row(
                children: [
                  _buildHeaderButton(
                    isDark: isDark,
                    icon: isDark
                        ? Icons.wb_sunny_rounded
                        : Icons.dark_mode_rounded,
                    color: isDark ? Colors.yellow : AppColors.textSecondaryLight,
                    onTap: () => themeProvider.toggleTheme(),
                  ),
                  const SizedBox(width: 8),
                  Stack(
                    children: [
                      _buildHeaderButton(
                        isDark: isDark,
                        icon: Icons.notifications_rounded,
                        color: isDark
                            ? AppColors.textSecondaryDark
                            : AppColors.textSecondaryLight,
                        onTap: () {
                          setState(() => _showNotifications = true);
                          _fetchUnread();
                        },
                      ),
                      if (_unreadCount > 0)
                        Positioned(
                          top: 10,
                          right: 10,
                          child: Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(
                              color: AppColors.danger,
                              shape: BoxShape.circle,
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(width: 8),
                  _buildHeaderButton(
                    isDark: isDark,
                    icon: Icons.logout_rounded,
                    color: isDark
                        ? AppColors.textSecondaryDark
                        : AppColors.textSecondaryLight,
                    onTap: () async {
                      await context.read<AuthProvider>().logout();
                      if (mounted) {
                        Navigator.pushReplacementNamed(context, '/auth');
                      }
                    },
                  ),
                ],
              ),
            ],
          ),

          const SizedBox(height: 20),

          // Search form
          SearchFormWidget(
            onSearch: _handleSearch,
          ),

          const SizedBox(height: 16),

          // Promo card - mirrors the dark card in original
          // <div className="bg-[#1e1b4b] rounded-[32px] p-6 text-white ...">
          GestureDetector(
            onTap: () {
              _handleSearch('khartoum', 'port_sudan', '');
              showToast(
                  context, i18n.t('toast.promoActivated'), 'info');
            },
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: const Color(0xFF1E1B4B),
                borderRadius: BorderRadius.circular(32),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.purple900.withOpacity(0.4),
                    blurRadius: 24,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.1),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: Colors.white.withOpacity(0.1),
                            ),
                          ),
                          child: Text(
                            '${i18n.t('home.specialOffer')} 🔥',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          i18n.t('home.discount10'),
                          style: GoogleFonts.tajawal(
                            color: Colors.white,
                            fontSize: 24,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          i18n.t('home.onPortSudanTrips'),
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.8),
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    width: 64,
                    height: 64,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFFFB923C), Color(0xFFEA580C)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(20),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.orange.withOpacity(0.4),
                          blurRadius: 12,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.confirmation_number_rounded,
                      color: Colors.white,
                      size: 32,
                    ),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 80), // bottom nav space
        ],
      ),
    );
  }

  Widget _buildResults(
      BuildContext context, bool isDark, AppLocalizations i18n) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              _buildHeaderButton(
                isDark: isDark,
                icon: Icons.arrow_back_rounded,
                color: isDark
                    ? AppColors.textSecondaryDark
                    : AppColors.textSecondaryLight,
                onTap: () => setState(() => _step = 'search'),
              ),
              const SizedBox(width: 12),
              Text(
                i18n.t('trips.availableTrips'),
                style: TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w900,
                  color: isDark
                      ? AppColors.textPrimaryDark
                      : AppColors.textPrimaryLight,
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: _loading
              ? const Center(
                  child: CircularProgressIndicator(color: AppColors.primary))
              : _searchResults.isEmpty
                  ? Center(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.directions_bus_rounded,
                              size: 64,
                              color: isDark
                                  ? AppColors.textSecondaryDark
                                  : AppColors.textSecondaryLight),
                          const SizedBox(height: 16),
                          Text(
                            i18n.t('trips.noTrips'),
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              color: isDark
                                  ? AppColors.textPrimaryDark
                                  : AppColors.textPrimaryLight,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            i18n.t('trips.noTripsDesc'),
                            style: TextStyle(
                              color: isDark
                                  ? AppColors.textSecondaryDark
                                  : AppColors.textSecondaryLight,
                            ),
                          ),
                          const SizedBox(height: 20),
                          AppButton(
                            label: i18n.t('common.searchAgain'),
                            isOutline: true,
                            width: 160,
                            onPressed: () =>
                                setState(() => _step = 'search'),
                          ),
                        ],
                      ),
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemCount: _searchResults.length,
                      separatorBuilder: (_, __) =>
                          const SizedBox(height: 12),
                      itemBuilder: (context, index) {
                        final trip = _searchResults[index];
                        return TripCardWidget(
                          trip: trip,
                          onTap: () {
                            setState(() {
                              _selectedTrip = trip;
                              _step = 'seats';
                            });
                          },
                        );
                      },
                    ),
        ),
      ],
    );
  }

  Future<void> _handlePayment(String bookingId) async {
    setState(() {
      _finalBookingId = bookingId;
      _step = 'ticket';
    });
  }

  Widget _buildHeaderButton({
    required bool isDark,
    required IconData icon,
    required Color color,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: isDark ? AppColors.slate800 : Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isDark ? AppColors.slate700 : AppColors.borderLight,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.05),
              blurRadius: 8,
            ),
          ],
        ),
        child: Icon(icon, color: color, size: 20),
      ),
    );
  }
}
