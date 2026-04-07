import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/models/models.dart';
import '../../core/providers/providers.dart';
import '../../core/services/api_service.dart';

// ============================================================
// NotificationsPanel - mirrors Notifications.tsx
// Slide-in panel from the right with notification list
// ============================================================
class NotificationsPanel extends StatefulWidget {
  final bool isOpen;
  final VoidCallback onClose;
  final String userId;

  const NotificationsPanel({
    super.key,
    required this.isOpen,
    required this.onClose,
    required this.userId,
  });

  @override
  State<NotificationsPanel> createState() => _NotificationsPanelState();
}

class _NotificationsPanelState extends State<NotificationsPanel>
    with SingleTickerProviderStateMixin {
  List<NotificationModel> _notifications = [];
  bool _loading = false;
  late AnimationController _animCtrl;
  late Animation<Offset> _slideAnim;

  @override
  void initState() {
    super.initState();
    _animCtrl = AnimationController(
      duration: const Duration(milliseconds: 300),
      vsync: this,
    );
    _slideAnim = Tween<Offset>(
      begin: const Offset(1, 0),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _animCtrl,
      curve: Curves.easeOutCubic,
    ));
  }

  @override
  void didUpdateWidget(NotificationsPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isOpen && !oldWidget.isOpen) {
      _animCtrl.forward();
      _fetchNotifications();
      _markRead();
    } else if (!widget.isOpen && oldWidget.isOpen) {
      _animCtrl.reverse();
    }
  }

  @override
  void dispose() {
    _animCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetchNotifications() async {
    setState(() => _loading = true);
    try {
      final data = await ApiService.getNotifications(widget.userId);
      if (mounted) setState(() => _notifications = data);
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _markRead() async {
    try {
      await ApiService.markAllRead();
    } catch (_) {}
  }

  IconData _getIcon(String type) {
    switch (type) {
      case 'booking':
        return Icons.calendar_today_rounded;
      case 'system':
        return Icons.credit_card_rounded;
      case 'promo':
        return Icons.local_offer_rounded;
      default:
        return Icons.info_outline_rounded;
    }
  }

  Color _getIconColor(String type) {
    switch (type) {
      case 'booking':
        return AppColors.primary;
      case 'system':
        return AppColors.emerald500;
      case 'promo':
        return AppColors.accent;
      default:
        return AppColors.textSecondaryLight;
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.isOpen && !_animCtrl.isAnimating) return const SizedBox();

    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Stack(
      children: [
        // Backdrop
        GestureDetector(
          onTap: widget.onClose,
          child: AnimatedOpacity(
            opacity: widget.isOpen ? 1 : 0,
            duration: const Duration(milliseconds: 200),
            child: Container(
              color: Colors.black.withOpacity(0.2),
            ),
          ),
        ),

        // Panel
        Align(
          alignment: AlignmentDirectional.centerEnd,
          child: SlideTransition(
            position: _slideAnim,
            child: Container(
              width: MediaQuery.of(context).size.width * 0.85,
              constraints: const BoxConstraints(maxWidth: 380),
              decoration: BoxDecoration(
                color: isDark ? AppColors.slate800 : Colors.white,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.15),
                    blurRadius: 32,
                    offset: const Offset(-4, 0),
                  ),
                ],
              ),
              child: Column(
                children: [
                  // Header
                  Container(
                    padding: EdgeInsets.fromLTRB(
                        20, MediaQuery.of(context).padding.top + 12, 20, 16),
                    decoration: BoxDecoration(
                      color: isDark
                          ? AppColors.slate800.withOpacity(0.8)
                          : Colors.white.withOpacity(0.8),
                      border: Border(
                        bottom: BorderSide(
                          color: isDark
                              ? AppColors.slate700
                              : AppColors.borderLight,
                        ),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.notifications_rounded,
                            color: AppColors.primary, size: 24),
                        const SizedBox(width: 8),
                        Text(
                          'الإشعارات',
                          style: GoogleFonts.tajawal(
                            fontSize: 20,
                            fontWeight: FontWeight.w900,
                            color: isDark
                                ? AppColors.textPrimaryDark
                                : AppColors.textPrimaryLight,
                          ),
                        ),
                        const Spacer(),
                        GestureDetector(
                          onTap: widget.onClose,
                          child: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: isDark
                                  ? AppColors.slate700
                                  : const Color(0xFFF3F4F6),
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              Icons.close_rounded,
                              size: 20,
                              color: isDark
                                  ? AppColors.textSecondaryDark
                                  : AppColors.textPrimaryLight,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Content
                  Expanded(
                    child: Container(
                      color: isDark ? AppColors.slate900 : const Color(0xFFF9FAFB),
                      child: _loading && _notifications.isEmpty
                          ? const Center(
                              child: CircularProgressIndicator(
                                  color: AppColors.primary))
                          : _notifications.isEmpty
                              ? Center(
                                  child: Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Icon(
                                        Icons.notifications_none_rounded,
                                        size: 48,
                                        color: isDark
                                            ? AppColors.textSecondaryDark
                                            : const Color(0xFFD1D5DB),
                                      ),
                                      const SizedBox(height: 12),
                                      Text(
                                        'لا توجد إشعارات',
                                        style: GoogleFonts.tajawal(
                                          fontSize: 16,
                                          fontWeight: FontWeight.w700,
                                          color: isDark
                                              ? AppColors.textSecondaryDark
                                              : AppColors.textSecondaryLight,
                                        ),
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        'ستظهر الإشعارات هنا عند وصولها',
                                        style: GoogleFonts.tajawal(
                                          fontSize: 13,
                                          color: isDark
                                              ? AppColors.textSecondaryDark
                                              : AppColors.textSecondaryLight,
                                        ),
                                      ),
                                    ],
                                  ),
                                )
                              : ListView.separated(
                                  padding: const EdgeInsets.all(12),
                                  itemCount: _notifications.length,
                                  separatorBuilder: (_, __) =>
                                      const SizedBox(height: 8),
                                  itemBuilder: (context, index) {
                                    final note = _notifications[index];
                                    return Container(
                                      padding: const EdgeInsets.all(14),
                                      decoration: BoxDecoration(
                                        color: note.read
                                            ? (isDark
                                                ? AppColors.slate800
                                                : Colors.white)
                                            : (isDark
                                                ? AppColors.purple900
                                                    .withOpacity(0.15)
                                                : const Color(0xFFF5F3FF)),
                                        borderRadius: BorderRadius.circular(16),
                                        border: Border.all(
                                          color: isDark
                                              ? AppColors.slate700
                                              : AppColors.borderLight,
                                        ),
                                      ),
                                      child: Row(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Container(
                                            padding: const EdgeInsets.all(8),
                                            decoration: BoxDecoration(
                                              color: note.read
                                                  ? (isDark
                                                      ? AppColors.slate700
                                                      : const Color(0xFFF3F4F6))
                                                  : (isDark
                                                      ? AppColors.slate800
                                                      : Colors.white),
                                              borderRadius:
                                                  BorderRadius.circular(12),
                                              boxShadow: note.read
                                                  ? null
                                                  : [
                                                      BoxShadow(
                                                        color: Colors.black
                                                            .withOpacity(0.05),
                                                        blurRadius: 4,
                                                      ),
                                                    ],
                                            ),
                                            child: Icon(
                                              _getIcon(note.type),
                                              size: 20,
                                              color: _getIconColor(note.type),
                                            ),
                                          ),
                                          const SizedBox(width: 12),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  note.title,
                                                  style: GoogleFonts.tajawal(
                                                    fontSize: 14,
                                                    fontWeight: FontWeight.w700,
                                                    color: isDark
                                                        ? AppColors
                                                            .textPrimaryDark
                                                        : AppColors
                                                            .textPrimaryLight,
                                                  ),
                                                ),
                                                const SizedBox(height: 2),
                                                Text(
                                                  note.message,
                                                  style: GoogleFonts.tajawal(
                                                    fontSize: 12,
                                                    height: 1.4,
                                                    color: isDark
                                                        ? AppColors
                                                            .textSecondaryDark
                                                        : AppColors
                                                            .textSecondaryLight,
                                                  ),
                                                ),
                                                const SizedBox(height: 6),
                                                Text(
                                                  _formatDate(note.date),
                                                  style: GoogleFonts.tajawal(
                                                    fontSize: 10,
                                                    fontWeight: FontWeight.w500,
                                                    color: isDark
                                                        ? const Color(
                                                            0xFF64748B)
                                                        : AppColors
                                                            .textSecondaryLight,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ],
                                      ),
                                    );
                                  },
                                ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  String _formatDate(String dateStr) {
    try {
      final date = DateTime.tryParse(dateStr);
      if (date == null) return dateStr;
      return '${date.day}/${date.month}/${date.year} ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
    } catch (_) {
      return dateStr;
    }
  }
}

// Slate shim
extension _NotifColors on AppColors {
  static const slate900 = Color(0xFF0F172A);
}
