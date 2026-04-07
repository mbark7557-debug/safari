import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/providers/providers.dart';
import '../../core/i18n/translations.dart';

// ============================================================
// ChatScreen - mirrors ChatPage.tsx (ChatView)
// AI assistant chat with message bubbles, typing indicator,
// suggested questions, and send button
// ============================================================

class ChatMessage {
  final String id;
  final String role; // 'user' | 'model'
  final String text;
  final DateTime timestamp;
  final bool isError;

  ChatMessage({
    required this.id,
    required this.role,
    required this.text,
    required this.timestamp,
    this.isError = false,
  });
}

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key});

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> with TickerProviderStateMixin {
  final List<ChatMessage> _messages = [];
  final _inputCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();
  bool _isLoading = false;

  // Suggested questions - matching original
  static const _suggestedQuestionsAr = [
    'كيف أحجز رحلة؟',
    'ما هي أسعار التذاكر؟',
    'ما هي سياسة الإلغاء؟',
    'ما هي طرق الدفع؟',
  ];
  static const _suggestedQuestionsEn = [
    'How to book a trip?',
    'What are ticket prices?',
    'What is the cancellation policy?',
    'What are the payment methods?',
  ];

  @override
  void initState() {
    super.initState();
    // Welcome message - mirrors original
    _messages.add(ChatMessage(
      id: 'welcome',
      role: 'model',
      text: 'مرحباً بك! أنا مساعد سفرك الذكي 🤖\n\nيمكنني مساعدتك في حجز الرحلات والإجابة على أي استفسار.',
      timestamp: DateTime.now(),
    ));
  }

  @override
  void dispose() {
    _inputCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        _scrollCtrl.animateTo(
          _scrollCtrl.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _handleSend([String? textOverride]) async {
    final text = (textOverride ?? _inputCtrl.text).trim();
    if (text.isEmpty || _isLoading) return;

    final userMsg = ChatMessage(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      role: 'user',
      text: text,
      timestamp: DateTime.now(),
    );

    setState(() {
      _messages.add(userMsg);
      _inputCtrl.clear();
      _isLoading = true;
    });
    _scrollToBottom();

    // Simulate AI response (in the original, this calls Gemini API)
    await Future.delayed(const Duration(seconds: 1));

    final botResponse = _generateLocalResponse(text);

    if (mounted) {
      setState(() {
        _messages.add(ChatMessage(
          id: (DateTime.now().millisecondsSinceEpoch + 1).toString(),
          role: 'model',
          text: botResponse,
          timestamp: DateTime.now(),
        ));
        _isLoading = false;
      });
      _scrollToBottom();
    }
  }

  // Simple local response generator (placeholder for Gemini)
  String _generateLocalResponse(String question) {
    final q = question.toLowerCase();
    if (q.contains('حجز') || q.contains('book')) {
      return 'لحجز رحلة:\n1. من الصفحة الرئيسية اختر مدينة المغادرة والوصول\n2. اختر التاريخ واضغط بحث\n3. اختر الرحلة المناسبة\n4. اختر المقاعد\n5. أكد الحجز وادفع عبر التحويل البنكي';
    } else if (q.contains('سعر') || q.contains('price') || q.contains('تذاكر')) {
      return 'أسعار التذاكر تختلف حسب:\n• المسار (مثال: الخرطوم - بورتسودان)\n• الوكالة المشغلة\n• نوع الباص (عادي / VIP)\n\nيمكنك البحث عن الرحلات لمعرفة الأسعار المحدثة.';
    } else if (q.contains('إلغاء') || q.contains('cancel')) {
      return 'سياسة الإلغاء:\n• يمكنك إلغاء الحجز من صفحة "رحلاتي"\n• الإلغاء قبل 24 ساعة من موعد الرحلة: استرداد كامل\n• الإلغاء خلال 24 ساعة: قد يخضع لرسوم إلغاء';
    } else if (q.contains('دفع') || q.contains('payment')) {
      return 'طرق الدفع المتاحة:\n• التحويل البنكي (بنكك)\n• الدفع النقدي في الكاونتر\n\nبعد التحويل، ارفع صورة الإيصال لتأكيد الحجز بسرعة.';
    }
    return 'شكراً لسؤالك! أنا هنا لمساعدتك في أي استفسار عن الحجوزات والرحلات. يمكنك سؤالي عن:\n• كيفية الحجز\n• الأسعار\n• سياسة الإلغاء\n• طرق الدفع';
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final localeProvider = context.watch<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);
    final isRtl = localeProvider.isArabic;
    final suggestedQuestions =
        isRtl ? _suggestedQuestionsAr : _suggestedQuestionsEn;

    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: isDark ? AppColors.backgroundDark : Colors.white,
        body: SafeArea(
          child: Column(
            children: [
              // ---- Chat Header ----
              // mirrors: <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-b">
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                decoration: BoxDecoration(
                  color: isDark ? AppColors.slate800 : const Color(0xFFF9FAFB),
                  border: Border(
                    bottom: BorderSide(
                      color: isDark ? AppColors.slate700 : AppColors.borderLight,
                    ),
                  ),
                ),
                child: Row(
                  children: [
                    // AI Avatar
                    Stack(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.primary,
                            borderRadius: BorderRadius.circular(16),
                            boxShadow: [
                              BoxShadow(
                                color: AppColors.primary.withOpacity(0.3),
                                blurRadius: 12,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: const Icon(Icons.auto_awesome_rounded,
                              color: Colors.white, size: 20),
                        ),
                        Positioned(
                          bottom: -2,
                          right: -2,
                          child: Container(
                            width: 14,
                            height: 14,
                            decoration: BoxDecoration(
                              color: AppColors.secondary,
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: isDark
                                    ? AppColors.slate800
                                    : Colors.white,
                                width: 3,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(width: 14),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'مساعد سفرك الذكي',
                          style: GoogleFonts.tajawal(
                            fontSize: 16,
                            fontWeight: FontWeight.w900,
                            color: isDark
                                ? AppColors.textPrimaryDark
                                : AppColors.textPrimaryLight,
                          ),
                        ),
                        Row(
                          children: [
                            Container(
                              width: 6,
                              height: 6,
                              decoration: const BoxDecoration(
                                color: AppColors.secondary,
                                shape: BoxShape.circle,
                              ),
                            ),
                            const SizedBox(width: 4),
                            Text(
                              'متاح الآن',
                              style: GoogleFonts.tajawal(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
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
                    // Action buttons - mirrors original phone/video/debug buttons
                    _headerBtn(Icons.phone_rounded, isDark),
                    const SizedBox(width: 8),
                    _headerBtn(Icons.videocam_rounded, isDark),
                  ],
                ),
              ),

              // ---- Messages Area ----
              Expanded(
                child: Container(
                  color: isDark
                      ? AppColors.backgroundDark
                      : const Color(0xFFFAFAFC),
                  child: ListView.builder(
                    controller: _scrollCtrl,
                    padding: const EdgeInsets.all(16),
                    itemCount: _messages.length +
                        (_isLoading ? 1 : 0) +
                        1, // +1 for "conversation start" label
                    itemBuilder: (context, index) {
                      // "Conversation start" label
                      if (index == 0) {
                        return Center(
                          child: Container(
                            margin: const EdgeInsets.only(bottom: 16),
                            padding: const EdgeInsets.symmetric(
                                horizontal: 16, vertical: 6),
                            decoration: BoxDecoration(
                              color: isDark
                                  ? AppColors.slate800
                                  : Colors.white,
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                color: isDark
                                    ? AppColors.slate700
                                    : AppColors.borderLight,
                              ),
                            ),
                            child: Text(
                              'بداية المحادثة',
                              style: GoogleFonts.tajawal(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.5,
                                color: isDark
                                    ? AppColors.textSecondaryDark
                                    : AppColors.textSecondaryLight,
                              ),
                            ),
                          ),
                        );
                      }

                      // Typing indicator
                      if (_isLoading && index == _messages.length + 1) {
                        return _buildTypingIndicator(isDark);
                      }

                      // Regular message
                      final msgIndex = index - 1;
                      if (msgIndex >= _messages.length) return const SizedBox();
                      final msg = _messages[msgIndex];
                      return _buildMessageBubble(msg, isDark);
                    },
                  ),
                ),
              ),

              // ---- Suggested Questions ----
              if (!_isLoading &&
                  _messages.isNotEmpty &&
                  _messages.last.role == 'model')
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: suggestedQuestions.map((q) {
                        return Padding(
                          padding: const EdgeInsets.only(left: 8),
                          child: GestureDetector(
                            onTap: () => _handleSend(q),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 14, vertical: 10),
                              decoration: BoxDecoration(
                                color: isDark
                                    ? AppColors.slate800
                                    : Colors.white,
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(
                                  color: isDark
                                      ? AppColors.slate700
                                      : const Color(0xFFEDE9FE),
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withOpacity(0.03),
                                    blurRadius: 6,
                                  ),
                                ],
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(Icons.help_outline_rounded,
                                      size: 14, color: AppColors.primary),
                                  const SizedBox(width: 6),
                                  Text(
                                    q,
                                    style: GoogleFonts.tajawal(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                      color: AppColors.primary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ),

              // ---- Input Area ----
              // mirrors: <div className="p-4 bg-white border-t border-gray-100">
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: isDark ? AppColors.slate800 : Colors.white,
                  border: Border(
                    top: BorderSide(
                      color: isDark ? AppColors.slate700 : AppColors.borderLight,
                    ),
                  ),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        decoration: BoxDecoration(
                          color: isDark
                              ? AppColors.slate900
                              : const Color(0xFFF9FAFB),
                          borderRadius: BorderRadius.circular(24),
                          border: Border.all(
                            color: isDark
                                ? AppColors.slate700
                                : AppColors.borderLight,
                          ),
                        ),
                        child: TextField(
                          controller: _inputCtrl,
                          textDirection: TextDirection.rtl,
                          onSubmitted: (_) => _handleSend(),
                          style: GoogleFonts.tajawal(
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                            color: isDark
                                ? AppColors.textPrimaryDark
                                : AppColors.textPrimaryLight,
                          ),
                          decoration: InputDecoration(
                            hintText: 'اكتب رسالتك هنا...',
                            hintStyle: GoogleFonts.tajawal(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              color: isDark
                                  ? AppColors.textSecondaryDark
                                  : AppColors.textSecondaryLight,
                            ),
                            border: InputBorder.none,
                            contentPadding: const EdgeInsets.symmetric(
                                vertical: 14),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    GestureDetector(
                      onTap: () => _handleSend(),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: _inputCtrl.text.trim().isNotEmpty && !_isLoading
                              ? AppColors.primary
                              : (isDark
                                  ? AppColors.slate700
                                  : const Color(0xFFE5E7EB)),
                          shape: BoxShape.circle,
                          boxShadow: _inputCtrl.text.trim().isNotEmpty
                              ? [
                                  BoxShadow(
                                    color:
                                        AppColors.primary.withOpacity(0.3),
                                    blurRadius: 12,
                                    offset: const Offset(0, 4),
                                  ),
                                ]
                              : null,
                        ),
                        child: Icon(
                          _isLoading
                              ? Icons.hourglass_top_rounded
                              : Icons.send_rounded,
                          color: _inputCtrl.text.trim().isNotEmpty && !_isLoading
                              ? Colors.white
                              : (isDark
                                  ? AppColors.textSecondaryDark
                                  : AppColors.textSecondaryLight),
                          size: 20,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _headerBtn(IconData icon, bool isDark) {
    return Container(
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate700 : Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: isDark ? AppColors.slate700 : AppColors.borderLight,
        ),
      ),
      child: Icon(icon,
          size: 20,
          color: isDark
              ? AppColors.textSecondaryDark
              : AppColors.textSecondaryLight),
    );
  }

  Widget _buildMessageBubble(ChatMessage msg, bool isDark) {
    final isUser = msg.role == 'user';
    final time =
        '${msg.timestamp.hour.toString().padLeft(2, '0')}:${msg.timestamp.minute.toString().padLeft(2, '0')}';

    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        mainAxisAlignment:
            isUser ? MainAxisAlignment.end : MainAxisAlignment.start,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          if (!isUser)
            // Bot avatar
            Container(
              width: 32,
              height: 32,
              margin: const EdgeInsets.only(left: 8),
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: isDark ? AppColors.slate800 : Colors.white,
                border: Border.all(
                  color: isDark ? AppColors.slate700 : AppColors.borderLight,
                ),
              ),
              child: const Icon(Icons.smart_toy_rounded,
                  size: 16, color: AppColors.primary),
            ),
          Flexible(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                gradient: isUser
                    ? const LinearGradient(
                        colors: [AppColors.primary, AppColors.primaryDark],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      )
                    : null,
                color: isUser
                    ? null
                    : msg.isError
                        ? (isDark
                            ? AppColors.danger.withOpacity(0.15)
                            : const Color(0xFFFEF2F2))
                        : (isDark ? AppColors.slate800 : Colors.white),
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(20),
                  topRight: const Radius.circular(20),
                  bottomLeft: Radius.circular(isUser ? 20 : 4),
                  bottomRight: Radius.circular(isUser ? 4 : 20),
                ),
                border: isUser
                    ? null
                    : Border.all(
                        color: msg.isError
                            ? (isDark
                                ? AppColors.danger.withOpacity(0.3)
                                : const Color(0xFFFEE2E2))
                            : (isDark
                                ? AppColors.slate700
                                : AppColors.borderLight),
                      ),
                boxShadow: [
                  BoxShadow(
                    color: isUser
                        ? AppColors.primary.withOpacity(0.2)
                        : Colors.black.withOpacity(0.03),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    msg.text,
                    style: GoogleFonts.tajawal(
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                      color: isUser
                          ? Colors.white
                          : msg.isError
                              ? AppColors.danger
                              : (isDark
                                  ? AppColors.textPrimaryDark
                                  : const Color(0xFF374151)),
                      height: 1.6,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Align(
                    alignment: AlignmentDirectional.centerEnd,
                    child: Text(
                      time,
                      style: TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w600,
                        color: isUser
                            ? Colors.white.withOpacity(0.7)
                            : (isDark
                                ? AppColors.textSecondaryDark
                                : AppColors.textSecondaryLight),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (isUser)
            Container(
              width: 32,
              height: 32,
              margin: const EdgeInsets.only(right: 8),
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: const Color(0xFFEDE9FE),
              ),
              child: const Icon(Icons.person_rounded,
                  size: 16, color: AppColors.primary),
            ),
        ],
      ),
    );
  }

  Widget _buildTypingIndicator(bool isDark) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        children: [
          Container(
            width: 32,
            height: 32,
            margin: const EdgeInsets.only(left: 8),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: isDark ? AppColors.slate800 : Colors.white,
              border: Border.all(
                color: isDark ? AppColors.slate700 : AppColors.borderLight,
              ),
            ),
            child: const Icon(Icons.smart_toy_rounded,
                size: 16, color: AppColors.primary),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
            decoration: BoxDecoration(
              color: isDark ? AppColors.slate800 : Colors.white,
              borderRadius: const BorderRadius.only(
                topLeft: Radius.circular(20),
                topRight: Radius.circular(20),
                bottomLeft: Radius.circular(4),
                bottomRight: Radius.circular(20),
              ),
              border: Border.all(
                color: isDark ? AppColors.slate700 : AppColors.borderLight,
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: List.generate(3, (i) {
                return TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0.3, end: 1.0),
                  duration: Duration(milliseconds: 600 + i * 200),
                  builder: (context, value, child) => Opacity(
                    opacity: value,
                    child: Container(
                      width: 8,
                      height: 8,
                      margin: const EdgeInsets.symmetric(horizontal: 2),
                      decoration: BoxDecoration(
                        color: AppColors.primary.withOpacity(0.4),
                        shape: BoxShape.circle,
                      ),
                    ),
                  ),
                );
              }),
            ),
          ),
        ],
      ),
    );
  }
}
