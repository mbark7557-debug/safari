import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/app_theme.dart';

// ============================================================
// SplashScreen - perfectly mirrors App.tsx splash logic
// Same 2500ms timer, logo scale-in, title slide-up, spinner
// ============================================================
class SplashScreen extends StatefulWidget {
  final VoidCallback onComplete;

  const SplashScreen({super.key, required this.onComplete});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with TickerProviderStateMixin {
  // Animation controllers matching CSS animations
  late AnimationController _glowController;    // animate-pulse-slow (3s)
  late AnimationController _scaleController;   // animate-scale-in
  late AnimationController _slideController;   // animate-slide-up (title)
  late AnimationController _fadeController;    // animate-fade-in (subtext)
  late AnimationController _spinnerController; // animate-fade-in (spinner delay)
  late AnimationController _spinController;    // infinite spin

  // Animations
  late Animation<double> _glowOpacity;
  late Animation<double> _logoScale;
  late Animation<Offset> _titleSlide;
  late Animation<double> _titleFade;
  late Animation<double> _subtextFade;
  late Animation<double> _spinnerFade;

  @override
  void initState() {
    super.initState();

    // Glow: animate-pulse-slow (3s infinite)
    _glowController = AnimationController(
      duration: const Duration(milliseconds: 3000),
      vsync: this,
    )..repeat(reverse: true);
    _glowOpacity = Tween<double>(begin: 0.2, end: 0.8).animate(
      CurvedAnimation(parent: _glowController, curve: Curves.easeInOut),
    );

    // Scale-in: animate-scale-in
    _scaleController = AnimationController(
      duration: const Duration(milliseconds: 500),
      vsync: this,
    );
    _logoScale = Tween<double>(begin: 0.7, end: 1.0).animate(
      CurvedAnimation(parent: _scaleController, curve: Curves.elasticOut),
    );
    _scaleController.forward();

    // Slide-up: animate-slide-up (translateY 20px -> 0, 0.5s)
    _slideController = AnimationController(
      duration: const Duration(milliseconds: 500),
      vsync: this,
    );
    _titleSlide = Tween<Offset>(
      begin: const Offset(0, 0.4),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _slideController,
      curve: const Cubic(0.16, 1, 0.3, 1),
    ));
    _titleFade = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _slideController, curve: Curves.easeOut),
    );
    _slideController.forward();

    // Subtext fade-in with 0.2s delay
    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 400),
      vsync: this,
    );
    _subtextFade = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _fadeController, curve: Curves.easeOut),
    );
    Future.delayed(const Duration(milliseconds: 200), () {
      if (mounted) _fadeController.forward();
    });

    // Spinner fade with 0.4s delay
    _spinnerController = AnimationController(
      duration: const Duration(milliseconds: 400),
      vsync: this,
    );
    _spinnerFade = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _spinnerController, curve: Curves.easeOut),
    );
    Future.delayed(const Duration(milliseconds: 400), () {
      if (mounted) _spinnerController.forward();
    });

    // Spinner rotation
    _spinController = AnimationController(
      duration: const Duration(milliseconds: 1000),
      vsync: this,
    )..repeat();

    // Navigate after 2500ms - exact same as React app
    Future.delayed(const Duration(milliseconds: 2500), () {
      if (mounted) widget.onComplete();
    });
  }

  @override
  void dispose() {
    _glowController.dispose();
    _scaleController.dispose();
    _slideController.dispose();
    _fadeController.dispose();
    _spinnerController.dispose();
    _spinController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? AppColors.slate900 : const Color(0xFFF5F3FF),
      body: Container(
        decoration: BoxDecoration(
          gradient: isDark
              ? const LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0xFF1E1B4B), Color(0xFF0F172A)],
                )
              : const LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0xFFEDE9FE), Color(0xFFF3F4F6)],
                ),
        ),
        child: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              // Logo with glow - mirrors:
              // <div className="relative w-64 h-64 flex items-center justify-center mb-2">
              //   <div className="absolute inset-0 bg-purple-500/30 blur-[80px] rounded-full animate-pulse-slow"/>
              //   <img ... className="animate-scale-in" />
              // </div>
              SizedBox(
                width: 256,
                height: 256,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    // Glow blur effect
                    AnimatedBuilder(
                      animation: _glowOpacity,
                      builder: (context, _) => Container(
                        width: 200,
                        height: 200,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.primary
                                  .withOpacity(0.3 * _glowOpacity.value),
                              blurRadius: 80,
                              spreadRadius: 30,
                            ),
                          ],
                        ),
                      ),
                    ),
                    // Logo image with scale animation
                    ScaleTransition(
                      scale: _logoScale,
                      child: Container(
                        width: 160,
                        height: 160,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(36),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withOpacity(0.2),
                              blurRadius: 24,
                              offset: const Offset(0, 8),
                            ),
                          ],
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Image.asset(
                          'assets/logo.png',
                          fit: BoxFit.contain,
                          errorBuilder: (_, __, ___) => Container(
                            color: AppColors.primary,
                            child: const Icon(
                              Icons.directions_bus_rounded,
                              color: Colors.white,
                              size: 80,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 8),

              // App title: سفرك with gradient + slide-up
              // mirrors:
              // <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r
              //     from-purple-700 via-fuchsia-600 to-purple-700 ... animate-slide-up">سفرك</h1>
              SlideTransition(
                position: _titleSlide,
                child: FadeTransition(
                  opacity: _titleFade,
                  child: ShaderMask(
                    shaderCallback: (bounds) => LinearGradient(
                      colors: isDark
                          ? [
                              AppColors.purple400,
                              const Color(0xFFC084FC), // fuchsia-400
                              AppColors.purple400,
                            ]
                          : [
                              AppColors.purple700,
                              const Color(0xFFC026D3), // fuchsia-600
                              AppColors.purple700,
                            ],
                    ).createShader(bounds),
                    child: Text(
                      'سفرك',
                      style: GoogleFonts.tajawal(
                        fontSize: 48,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                        letterSpacing: -1,
                      ),
                    ),
                  ),
                ),
              ),

              const SizedBox(height: 8),

              // "Premium Travel" subtext with decorative lines
              // mirrors:
              // <div className="flex items-center justify-center gap-2 mt-1 animate-slide-up opacity-0"
              //      style={{ animationDelay: '0.2s' }}>
              //   <div className="h-[1px] w-8 bg-purple-200" />
              //   <p className="text-purple-400 font-bold text-xs tracking-[0.2em] uppercase">Premium Travel</p>
              //   <div className="h-[1px] w-8 bg-purple-200" />
              // </div>
              FadeTransition(
                opacity: _subtextFade,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      width: 32,
                      height: 1,
                      color: isDark
                          ? AppColors.purple700
                          : const Color(0xFFDDD6FE),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'PREMIUM TRAVEL',
                      style: GoogleFonts.tajawal(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 3,
                        color: isDark
                            ? AppColors.purple300
                            : AppColors.purple400,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      width: 32,
                      height: 1,
                      color: isDark
                          ? AppColors.purple700
                          : const Color(0xFFDDD6FE),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 32),

              // Loading spinner - mirrors Loader2 from lucide-react
              FadeTransition(
                opacity: _spinnerFade,
                child: RotationTransition(
                  turns: _spinController,
                  child: Icon(
                    Icons.refresh_rounded,
                    color: isDark ? AppColors.purple400 : AppColors.primary,
                    size: 32,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
