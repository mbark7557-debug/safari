import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/models.dart';
import '../services/api_service.dart';

// ============================================================
// AuthProvider - mirrors AuthContext.tsx
// ============================================================
class AuthProvider extends ChangeNotifier {
  UserModel? _user;
  bool _isLoading = true;

  UserModel? get user => _user;
  bool get isAuthenticated => _user != null;
  bool get isLoading => _isLoading;

  AuthProvider() {
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    try {
      await ApiService.init();
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('safark_access_token');
      if (token != null) {
        final profileData = await ApiService.getMe();
        _user = UserModel.fromJson(profileData);
      }
    } catch (e) {
      _user = null;
      await ApiService.clearToken();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<UserModel> login(String username, String password) async {
    _isLoading = true;
    notifyListeners();
    try {
      final response = await ApiService.login(username, password);
      final userProfile = response['user'] as Map<String, dynamic>;
      _user = UserModel.fromJson(userProfile);
      notifyListeners();
      return _user!;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> register(Map<String, dynamic> userData) async {
    _isLoading = true;
    notifyListeners();
    try {
      await ApiService.register({
        'username': userData['username'],
        'password': userData['password'],
        'email': userData['email'] ?? '${userData['username']}@safark.com',
        'fullName': userData['full_name'] ?? userData['username'],
        'phone': userData['phone'],
      });
      await login(userData['username'], userData['password']);
    } catch (e) {
      _isLoading = false;
      notifyListeners();
      rethrow;
    }
  }

  Future<void> logout() async {
    await ApiService.logout();
    _user = null;
    notifyListeners();
  }

  Future<void> refreshUser() async {
    if (_user == null) return;
    try {
      final profileData = await ApiService.getMe();
      _user = UserModel.fromJson(profileData);
      notifyListeners();
    } catch (_) {}
  }

  void updateUser(Map<String, dynamic> partial) {
    if (_user == null) return;
    // Simple partial update by re-parsing merged data
    notifyListeners();
  }
}

// ============================================================
// ThemeProvider - mirrors ThemeContext.tsx
// ============================================================
class ThemeProvider extends ChangeNotifier {
  static const String _kDarkModeKey = 'isDarkMode';
  bool _isDark = false;

  bool get isDark => _isDark;
  ThemeMode get themeMode => _isDark ? ThemeMode.dark : ThemeMode.light;

  ThemeProvider() {
    _loadTheme();
  }

  Future<void> _loadTheme() async {
    final prefs = await SharedPreferences.getInstance();
    _isDark = prefs.getBool(_kDarkModeKey) ?? false;
    notifyListeners();
  }

  Future<void> toggleTheme() async {
    _isDark = !_isDark;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_kDarkModeKey, _isDark);
    notifyListeners();
  }
}

// ============================================================
// LocaleProvider - mirrors LanguageProvider
// ============================================================
class LocaleProvider extends ChangeNotifier {
  static const String _kLangKey = 'language';
  String _language = 'ar';

  String get language => _language;
  Locale get locale => Locale(_language);
  bool get isArabic => _language == 'ar';

  LocaleProvider() {
    _loadLanguage();
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    _language = prefs.getString(_kLangKey) ?? 'ar';
    notifyListeners();
  }

  Future<void> setLanguage(String lang) async {
    _language = lang;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kLangKey, lang);
    notifyListeners();
  }

  void toggle() => setLanguage(_language == 'ar' ? 'en' : 'ar');
}
