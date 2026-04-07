import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/providers/providers.dart';
import '../../core/i18n/translations.dart';
import '../../shared/widgets/common_widgets.dart';

// ============================================================
// LoginScreen - mirrors AuthPage.tsx (AuthView component)
// Supports: login / register / forgot password views
// ============================================================
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen>
    with SingleTickerProviderStateMixin {
  // Auth state - mirrors useState in original
  String _view = 'login'; // 'login' | 'register' | 'forgot'
  bool _authLoading = false;

  // Controllers
  final _usernameCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _confirmPasswordCtrl = TextEditingController();
  final _fullNameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();

  // Forgot password
  int _forgotStep = 1;
  final _resetPhoneCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();
  final _newPasswordCtrl = TextEditingController();

  // Form errors
  Map<String, String> _formErrors = {};

  // Slide animation for card
  late AnimationController _animController;
  late Animation<Offset> _slideAnim;
  late Animation<double> _fadeAnim;

  @override
  void initState() {
    super.initState();
    _animController = AnimationController(
      duration: const Duration(milliseconds: 500),
      vsync: this,
    );
    _slideAnim = Tween<Offset>(
      begin: const Offset(0, 0.2),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _animController,
      curve: const Cubic(0.16, 1, 0.3, 1),
    ));
    _fadeAnim = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _animController, curve: Curves.easeOut),
    );
    _animController.forward();
  }

  @override
  void dispose() {
    _animController.dispose();
    _usernameCtrl.dispose();
    _passwordCtrl.dispose();
    _confirmPasswordCtrl.dispose();
    _fullNameCtrl.dispose();
    _phoneCtrl.dispose();
    _resetPhoneCtrl.dispose();
    _otpCtrl.dispose();
    _newPasswordCtrl.dispose();
    super.dispose();
  }

  void _clearErrors() => setState(() => _formErrors = {});

  void _switchView(String newView) {
    setState(() {
      _view = newView;
      _formErrors = {};
      if (newView == 'login') {
        _usernameCtrl.clear();
        _passwordCtrl.clear();
        _confirmPasswordCtrl.clear();
        _fullNameCtrl.clear();
        _phoneCtrl.clear();
      }
    });
    // Re-animate on view switch
    _animController.reset();
    _animController.forward();
  }

  // Matches handleAuth in AuthPage.tsx
  Future<void> _handleAuth() async {
    setState(() {
      _authLoading = true;
      _formErrors = {};
    });

    final authProvider = context.read<AuthProvider>();
    final localeProvider = context.read<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);

    try {
      if (_view == 'login') {
        // Validation
        final errors = <String, String>{};
        if (_usernameCtrl.text.trim().isEmpty) {
          errors['username'] = i18n.t('auth.usernameRequired');
        }
        if (_passwordCtrl.text.isEmpty) {
          errors['password'] = i18n.t('auth.passwordRequired');
        }
        if (errors.isNotEmpty) {
          setState(() => _formErrors = errors);
          throw Exception(i18n.t('auth.checkInputs'));
        }

        final loggedInUser = await authProvider.login(
          _usernameCtrl.text.trim(),
          _passwordCtrl.text,
        );

        if (!mounted) return;
        showToast(context, i18n.t('toastMessages.loginSuccess'), 'success');

        // Navigate based on role - matches original routing logic
        if (['admin', 'agency_manager', 'employee']
            .contains(loggedInUser.role)) {
          Navigator.pushReplacementNamed(context, '/dashboard');
        } else {
          Navigator.pushReplacementNamed(context, '/home');
        }
      } else if (_view == 'register') {
        final errors = <String, String>{};

        // Validate full name
        if (_fullNameCtrl.text.trim().isEmpty) {
          errors['fullName'] = i18n.t('auth.fullNameRequired');
        } else if (!RegExp(r'^[\u0600-\u06FFa-zA-Z\s]+$')
            .hasMatch(_fullNameCtrl.text.trim())) {
          errors['fullName'] = i18n.t('auth.nameLettersOnly');
        }

        // Validate phone
        if (_phoneCtrl.text.isEmpty) {
          errors['phone'] = i18n.t('auth.phoneRequired');
        } else if (!RegExp(r'^0[19]\d{8}$').hasMatch(_phoneCtrl.text)) {
          errors['phone'] = i18n.t('auth.invalidPhone');
        }

        // Validate username
        if (_usernameCtrl.text.trim().isEmpty) {
          errors['username'] = i18n.t('auth.usernameRequired');
        } else if (!RegExp(r'^[a-zA-Z0-9_]+$')
            .hasMatch(_usernameCtrl.text.trim())) {
          errors['username'] = i18n.t('auth.usernameAlphanumeric');
        }

        // Validate password
        if (_passwordCtrl.text.isEmpty) {
          errors['password'] = i18n.t('auth.passwordRequired');
        } else if (_passwordCtrl.text.length < 6) {
          errors['password'] = i18n.t('validation.passwordMinLength');
        }

        // Validate confirm password
        if (_confirmPasswordCtrl.text != _passwordCtrl.text) {
          errors['confirmPassword'] = i18n.t('auth.passwordConfirmMismatch');
        }

        if (errors.isNotEmpty) {
          setState(() => _formErrors = errors);
          throw Exception(i18n.t('auth.fixFormErrors'));
        }

        await authProvider.register({
          'username': _usernameCtrl.text.trim(),
          'password': _passwordCtrl.text,
          'full_name': _fullNameCtrl.text.trim(),
          'phone': _phoneCtrl.text,
        });

        if (!mounted) return;
        showToast(context, i18n.t('toastMessages.registerSuccess'), 'success');
        Navigator.pushReplacementNamed(context, '/home');
      }
    } catch (e) {
      if (!mounted) return;
      final errorMsg = e.toString().replaceFirst('Exception: ', '');
      showToast(context, errorMsg, 'error');
    } finally {
      if (mounted) setState(() => _authLoading = false);
    }
  }

  // Quick fill for dev testing - mirrors original dev buttons
  void _fillCredentials(String username, String password) {
    setState(() {
      _usernameCtrl.text = username;
      _passwordCtrl.text = password;
      _view = 'login';
      _formErrors = {};
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final themeProvider = context.watch<ThemeProvider>();
    final localeProvider = context.watch<LocaleProvider>();
    final i18n = AppLocalizations(localeProvider.language);
    final isRtl = localeProvider.isArabic;

    return Directionality(
      textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        backgroundColor: isDark ? AppColors.slate900 : const Color(0xFFF9FAFB),
        body: Stack(
          children: [
            // Purple gradient background (top half)
            // mirrors: <div className="absolute top-0 left-0 w-full h-1/2
            //   bg-gradient-to-b from-purple-100 dark:from-purple-900/30 to-transparent"/>
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              height: MediaQuery.of(context).size.height * 0.5,
              child: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: isDark
                        ? [
                            AppColors.purple900.withOpacity(0.3),
                            Colors.transparent,
                          ]
                        : [
                            const Color(0xFFEDE9FE),
                            Colors.transparent,
                          ],
                  ),
                ),
              ),
            ),

            // Language + Theme toggle buttons (top right)
            // mirrors: <div className="absolute top-4 right-4 flex gap-2 z-50">
            Positioned(
              top: MediaQuery.of(context).padding.top + 8,
              right: 16,
              child: Row(
                children: [
                  _buildTopButton(
                    isDark: isDark,
                    child: Text(
                      localeProvider.isArabic ? 'EN' : 'ع',
                      style: GoogleFonts.tajawal(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: isDark
                            ? AppColors.textSecondaryDark
                            : AppColors.textSecondaryLight,
                      ),
                    ),
                    onTap: () => localeProvider.toggle(),
                  ),
                  const SizedBox(width: 8),
                  _buildTopButton(
                    isDark: isDark,
                    child: Icon(
                      isDark ? Icons.wb_sunny_rounded : Icons.dark_mode_rounded,
                      size: 20,
                      color: isDark
                          ? AppColors.textSecondaryDark
                          : AppColors.textSecondaryLight,
                    ),
                    onTap: () => themeProvider.toggleTheme(),
                  ),
                ],
              ),
            ),

            // Main scrollable content
            SafeArea(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: Column(
                  children: [
                    const SizedBox(height: 16),

                    // Glass card container
                    // mirrors: <div className="glass-card w-full max-w-md p-6 sm:p-8 rounded-2xl ...">
                    SlideTransition(
                      position: _slideAnim,
                      child: FadeTransition(
                        opacity: _fadeAnim,
                        child: GlassCard(
                          padding: const EdgeInsets.all(28),
                          borderRadius: BorderRadius.circular(32),
                          child: Column(
                            children: [
                              // Logo with glow
                              // mirrors: <div className="relative mx-auto mb-6 w-48 h-48">
                              //   <div className="absolute inset-0 bg-purple-500/20 blur-[60px]...animate-pulse-slow"/>
                              //   <img className="w-32 h-32 object-contain animate-float ..."/>
                              // </div>
                              SizedBox(
                                width: 192,
                                height: 192,
                                child: Stack(
                                  alignment: Alignment.center,
                                  children: [
                                    Container(
                                      width: 160,
                                      height: 160,
                                      decoration: BoxDecoration(
                                        shape: BoxShape.circle,
                                        boxShadow: [
                                          BoxShadow(
                                            color: AppColors.primary
                                                .withOpacity(0.2),
                                            blurRadius: 60,
                                            spreadRadius: 20,
                                          ),
                                        ],
                                      ),
                                    ),
                                    Container(
                                      width: 128,
                                      height: 128,
                                      decoration: BoxDecoration(
                                        borderRadius:
                                            BorderRadius.circular(24),
                                        boxShadow: [
                                          BoxShadow(
                                            color:
                                                Colors.black.withOpacity(0.12),
                                            blurRadius: 24,
                                            offset: const Offset(0, 8),
                                          ),
                                        ],
                                      ),
                                      clipBehavior: Clip.antiAlias,
                                      child: Image.asset(
                                        'assets/logo.png',
                                        fit: BoxFit.contain,
                                        errorBuilder: (_, __, ___) =>
                                            Container(
                                          color: AppColors.primary,
                                          child: const Icon(
                                            Icons.directions_bus_rounded,
                                            color: Colors.white,
                                            size: 64,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),

                              const SizedBox(height: 4),

                              // Title: Login / Register / Forgot Password
                              Text(
                                _view == 'login'
                                    ? i18n.t('auth.login')
                                    : _view == 'register'
                                        ? i18n.t('auth.register')
                                        : i18n.t('auth.forgotPassword'),
                                style: GoogleFonts.tajawal(
                                  fontSize: 28,
                                  fontWeight: FontWeight.w900,
                                  color: isDark
                                      ? AppColors.textPrimaryDark
                                      : AppColors.textPrimaryLight,
                                ),
                              ),

                              const SizedBox(height: 4),

                              // Subtitle
                              Text(
                                _view == 'login'
                                    ? i18n.t('common.welcome')
                                    : _view == 'register'
                                        ? i18n.t('app.tagline')
                                        : i18n.t('auth.forgotPassword'),
                                style: GoogleFonts.tajawal(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w500,
                                  color: isDark
                                      ? AppColors.textSecondaryDark
                                      : AppColors.textSecondaryLight,
                                ),
                              ),

                              const SizedBox(height: 28),

                              // Form fields
                              if (_view == 'forgot')
                                _buildForgotForm(isDark, i18n)
                              else
                                _buildAuthForm(isDark, i18n),

                              // Switch view button
                              if (_view != 'forgot') ...[
                                const SizedBox(height: 8),
                                Divider(
                                  color: isDark
                                      ? AppColors.slate700
                                      : AppColors.borderLight,
                                ),
                                const SizedBox(height: 12),
                                TextButton(
                                  onPressed: () => _switchView(
                                      _view == 'login' ? 'register' : 'login'),
                                  child: Text(
                                    _view == 'login'
                                        ? i18n.t('auth.noAccount')
                                        : i18n.t('auth.haveAccount'),
                                    style: GoogleFonts.tajawal(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w700,
                                      color: AppColors.primary,
                                    ),
                                  ),
                                ),
                              ],

                              // Dev quick login - mirrors original
                              if (_view == 'login') ...[
                                Opacity(
                                  opacity: 0.4,
                                  child: Column(
                                    children: [
                                      Divider(
                                        color: isDark
                                            ? AppColors.slate700
                                            : AppColors.borderLight,
                                      ),
                                      const SizedBox(height: 8),
                                      Text(
                                        'تجربة سريعة (مطورين)',
                                        style: GoogleFonts.tajawal(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w700,
                                          color: isDark
                                              ? AppColors.textSecondaryDark
                                              : AppColors.textSecondaryLight,
                                          letterSpacing: 1.5,
                                        ),
                                      ),
                                      const SizedBox(height: 8),
                                      Row(
                                        children: [
                                          _buildDevButton('Admin', 'admin',
                                              '123456', isDark),
                                          const SizedBox(width: 8),
                                          _buildDevButton('Manager', 'manager',
                                              '123456', isDark),
                                          const SizedBox(width: 8),
                                          _buildDevButton(
                                              'Staff', 'staff', '123456', isDark),
                                          const SizedBox(width: 8),
                                          _buildDevButton(
                                              'User', 'ahmed', '123456', isDark),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                    ),

                    const SizedBox(height: 24),

                    // Copyright
                    Text(
                      i18n.t('app.copyright'),
                      style: GoogleFonts.tajawal(
                        fontSize: 10,
                        fontWeight: FontWeight.w500,
                        color: AppColors.textSecondaryLight.withOpacity(0.6),
                        letterSpacing: 1,
                      ),
                    ),

                    const SizedBox(height: 32),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAuthForm(bool isDark, AppLocalizations i18n) {
    return Column(
      children: [
        // Register-only fields
        if (_view == 'register') ...[
          AppTextField(
            label: i18n.t('auth.fullName'),
            hint: i18n.t('auth.fullName'),
            controller: _fullNameCtrl,
            prefixIcon: const Icon(Icons.person_rounded),
            keyboardType: TextInputType.name,
            errorText: _formErrors['fullName'],
            onChanged: (_) {
              if (_formErrors.containsKey('fullName')) {
                setState(() => _formErrors.remove('fullName'));
              }
            },
          ),
          const SizedBox(height: 16),
          AppTextField(
            label: i18n.t('auth.phone'),
            hint: '09xxxxxxxx',
            controller: _phoneCtrl,
            prefixIcon: const Icon(Icons.phone_rounded),
            keyboardType: TextInputType.phone,
            maxLength: 10,
            errorText: _formErrors['phone'],
            onChanged: (_) {
              if (_formErrors.containsKey('phone')) {
                setState(() => _formErrors.remove('phone'));
              }
            },
          ),
          const SizedBox(height: 16),
        ],

        // Username
        AppTextField(
          label: i18n.t('auth.username'),
          hint: 'Username',
          controller: _usernameCtrl,
          prefixIcon: const Icon(Icons.person_outline_rounded),
          textInputAction: TextInputAction.next,
          errorText: _formErrors['username'],
          onChanged: (_) {
            if (_formErrors.containsKey('username')) {
              setState(() => _formErrors.remove('username'));
            }
          },
        ),
        const SizedBox(height: 16),

        // Password
        AppTextField(
          label: i18n.t('auth.password'),
          hint: '••••••',
          controller: _passwordCtrl,
          prefixIcon: const Icon(Icons.lock_outline_rounded),
          isPassword: true,
          textInputAction: _view == 'register'
              ? TextInputAction.next
              : TextInputAction.done,
          errorText: _formErrors['password'],
          onChanged: (_) {
            if (_formErrors.containsKey('password')) {
              setState(() => _formErrors.remove('password'));
            }
          },
        ),

        // Confirm password (register only)
        if (_view == 'register') ...[
          const SizedBox(height: 16),
          AppTextField(
            label: i18n.t('auth.confirmPassword'),
            hint: '••••••',
            controller: _confirmPasswordCtrl,
            prefixIcon: const Icon(Icons.lock_rounded),
            isPassword: true,
            textInputAction: TextInputAction.done,
            errorText: _formErrors['confirmPassword'],
            onChanged: (_) {
              if (_formErrors.containsKey('confirmPassword')) {
                setState(() => _formErrors.remove('confirmPassword'));
              }
            },
          ),
        ],

        // Forgot password link (login only)
        if (_view == 'login') ...[
          const SizedBox(height: 8),
          Align(
            alignment: AlignmentDirectional.centerEnd,
            child: TextButton(
              onPressed: () => _switchView('forgot'),
              style: TextButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
              ),
              child: Text(
                i18n.t('auth.forgotPassword'),
                style: GoogleFonts.tajawal(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: AppColors.primary,
                ),
              ),
            ),
          ),
        ],

        const SizedBox(height: 20),

        // Submit button with gradient
        AppButton(
          label: _view == 'login'
              ? i18n.t('auth.login')
              : i18n.t('auth.register'),
          onPressed: _authLoading ? null : _handleAuth,
          isLoading: _authLoading,
          icon: const Icon(Icons.arrow_forward_rounded,
              color: Colors.white, size: 18),
        ),
      ],
    );
  }

  Widget _buildForgotForm(bool isDark, AppLocalizations i18n) {
    return Column(
      children: [
        if (_forgotStep == 1)
          AppTextField(
            label: 'رقم الهاتف',
            hint: '09xxxxxxxx',
            controller: _resetPhoneCtrl,
            prefixIcon: const Icon(Icons.phone_rounded),
            keyboardType: TextInputType.phone,
            maxLength: 10,
          ),
        if (_forgotStep == 2)
          AppTextField(
            label: 'رمز التحقق (1234)',
            hint: '----',
            controller: _otpCtrl,
            keyboardType: TextInputType.number,
            maxLength: 4,
          ),
        if (_forgotStep == 3)
          AppTextField(
            label: 'كلمة المرور الجديدة',
            controller: _newPasswordCtrl,
            prefixIcon: const Icon(Icons.lock_rounded),
            isPassword: true,
          ),
        const SizedBox(height: 20),
        AppButton(
          label: _forgotStep == 1
              ? 'إرسال الرمز'
              : _forgotStep == 2
                  ? 'تحقق'
                  : 'حفظ كلمة المرور',
          onPressed: _authLoading ? null : _handleForgotSubmit,
          isLoading: _authLoading,
        ),
        const SizedBox(height: 12),
        TextButton(
          onPressed: () {
            setState(() {
              _view = 'login';
              _forgotStep = 1;
            });
          },
          child: Text(
            'إلغاء',
            style: GoogleFonts.tajawal(
              fontSize: 14,
              fontWeight: FontWeight.w700,
              color: AppColors.textSecondaryLight,
            ),
          ),
        ),
      ],
    );
  }

  Future<void> _handleForgotSubmit() async {
    setState(() => _authLoading = true);
    try {
      if (_forgotStep == 1) {
        // Simulate sending SMS
        showToast(context, 'رمز التحقق: 1234', 'info');
        setState(() => _forgotStep = 2);
      } else if (_forgotStep == 2) {
        if (_otpCtrl.text != '1234') throw Exception('رمز التحقق غير صحيح');
        setState(() => _forgotStep = 3);
      } else if (_forgotStep == 3) {
        if (_newPasswordCtrl.text.length < 6) {
          throw Exception('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
        }
        if (mounted) {
          showToast(context, 'تم تغيير كلمة المرور بنجاح', 'success');
          _switchView('login');
        }
      }
    } catch (e) {
      if (mounted) {
        showToast(context, e.toString().replaceFirst('Exception: ', ''), 'error');
      }
    } finally {
      if (mounted) setState(() => _authLoading = false);
    }
  }

  Widget _buildTopButton({
    required bool isDark,
    required Widget child,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
          color: isDark
              ? AppColors.slate800.withOpacity(0.8)
              : Colors.white.withOpacity(0.8),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isDark
                ? AppColors.slate700.withOpacity(0.5)
                : Colors.white.withOpacity(0.5),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.1),
              blurRadius: 12,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Center(child: child),
      ),
    );
  }

  Widget _buildDevButton(
      String label, String username, String password, bool isDark) {
    return Expanded(
      child: GestureDetector(
        onTap: () => _fillCredentials(username, password),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: isDark ? AppColors.slate700 : AppColors.backgroundLight,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: GoogleFonts.tajawal(
              fontSize: 10,
              fontWeight: FontWeight.w700,
              color: isDark
                  ? AppColors.textSecondaryDark
                  : AppColors.textSecondaryLight,
            ),
          ),
        ),
      ),
    );
  }
}
