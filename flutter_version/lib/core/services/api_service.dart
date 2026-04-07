import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/models.dart';

// ============================================================
// API Service - matches the original TypeScript api.ts
// ============================================================

const String kApiBaseUrl = 'http://localhost:4000/api'; // Matches backend .env config
const String kTokenKey = 'safark_access_token';

class ApiService {
  static String? _accessToken;

  static Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();
    _accessToken = prefs.getString(kTokenKey);
  }

  static Future<void> setToken(String token) async {
    _accessToken = token;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(kTokenKey, token);
  }

  static Future<void> clearToken() async {
    _accessToken = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(kTokenKey);
  }

  static Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (_accessToken != null) 'Authorization': 'Bearer $_accessToken',
      };

  static Future<dynamic> _get(String path) async {
    final uri = Uri.parse('$kApiBaseUrl$path');
    final response = await http.get(uri, headers: _headers);
    return _handleResponse(response);
  }

  static Future<dynamic> _post(String path, Map<String, dynamic> body) async {
    final uri = Uri.parse('$kApiBaseUrl$path');
    final response = await http.post(
      uri,
      headers: _headers,
      body: jsonEncode(body),
    );
    return _handleResponse(response);
  }

  static Future<dynamic> _put(String path, Map<String, dynamic> body) async {
    final uri = Uri.parse('$kApiBaseUrl$path');
    final response = await http.put(
      uri,
      headers: _headers,
      body: jsonEncode(body),
    );
    return _handleResponse(response);
  }

  static dynamic _handleResponse(http.Response response) {
    if (response.statusCode >= 200 && response.statusCode < 300) {
      if (response.body.isEmpty) return null;
      return jsonDecode(response.body);
    } else {
      final body = jsonDecode(response.body);
      throw Exception(body['message'] ?? 'حدث خطأ في الاتصال بالخادم');
    }
  }

  // ============================================================
  // AUTH API
  // ============================================================
  static Future<Map<String, dynamic>> login(
      String username, String password) async {
    final data = await _post('/auth/login', {
      'username': username,
      'password': password,
    });
    if (data['accessToken'] != null) {
      await setToken(data['accessToken']);
    }
    return data;
  }

  static Future<void> register(Map<String, dynamic> userData) async {
    await _post('/auth/register', userData);
  }

  static Future<Map<String, dynamic>> getMe() async {
    return await _get('/auth/me');
  }

  static Future<void> logout() async {
    try {
      await _post('/auth/logout', {});
    } catch (_) {}
    await clearToken();
  }

  // ============================================================
  // TRIPS API
  // ============================================================
  static Future<List<TripModel>> getTrips({
    String? origin,
    String? destination,
  }) async {
    String query = '';
    if (origin != null) query += 'origin=$origin&';
    if (destination != null) query += 'destination=$destination&';
    
    final data = await _get('/trips?$query');
    final List list = data is List ? data : (data['trips'] ?? []);
    return list.map((e) => TripModel.fromJson(e)).toList();
  }

  static Future<List<int>> getTakenSeats(String tripId) async {
    final data = await _get('/trips/$tripId/taken-seats');
    return List<int>.from(data ?? []);
  }

  // ============================================================
  // BOOKING API
  // ============================================================
  static Future<Map<String, dynamic>> createBooking({
    required String tripId,
    required List<int> seats,
    required String paymentMethod,
  }) async {
    return await _post('/bookings', {
      'tripId': tripId,
      'seats': seats,
      'paymentMethod': paymentMethod,
    });
  }

  static Future<List<ReservationModel>> getMyBookings() async {
    final data = await _get('/bookings/my');
    final List list = data is List ? data : (data['bookings'] ?? []);
    return list.map((e) => ReservationModel.fromJson(e)).toList();
  }

  static Future<void> cancelBooking(String bookingId) async {
    await _post('/bookings/$bookingId/cancel', {});
  }

  static Future<void> uploadReceipt(String bookingId, List<int> fileBytes,
      String fileName) async {
    final uri = Uri.parse('$kApiBaseUrl/bookings/$bookingId/receipt');
    final request = http.MultipartRequest('POST', uri);
    request.headers.addAll({
      if (_accessToken != null) 'Authorization': 'Bearer $_accessToken',
    });
    request.files.add(http.MultipartFile.fromBytes(
      'receipt',
      fileBytes,
      filename: fileName,
    ));
    await request.send();
  }

  // ============================================================
  // NOTIFICATIONS API
  // ============================================================
  static Future<List<NotificationModel>> getNotifications(
      String userId) async {
    final data = await _get('/notifications?userId=$userId');
    final List list = data is List ? data : (data['notifications'] ?? []);
    return list.map((e) => NotificationModel.fromJson(e)).toList();
  }

  static Future<int> getUnreadCount() async {
    final data = await _get('/notifications/unread-count');
    return data['count'] ?? 0;
  }

  static Future<void> markAllRead() async {
    await _post('/notifications/mark-all-read', {});
  }

  // ============================================================
  // SYSTEM API
  // ============================================================
  static Future<Map<String, dynamic>?> getMaintenanceStatus() async {
    try {
      return await _get('/system/maintenance');
    } catch (_) {
      return null;
    }
  // ============================================================
  // ADMIN API
  // ============================================================
  static Future<Map<String, dynamic>> getSystemStats() async {
    final data = await _get('/admin/stats');
    return data is Map<String, dynamic> ? data : (data['data'] ?? {});
  }

  static Future<List<dynamic>> getAgencies() async {
    final data = await _get('/admin/agencies');
    return data is List ? data : (data['data'] ?? []);
  }

  static Future<void> toggleAgencyStatus(String id) async {
    await _put('/admin/agencies/$id/toggle-status', {});
  }

  static Future<List<dynamic>> getPendingReceipts() async {
    final data = await _get('/payments/pending');
    return data is List ? data : (data['data'] ?? []);
  }

  static Future<void> approveReceipt(String id) async {
    await _post('/payments/$id/approve', {});
  }

  static Future<void> rejectReceipt(String id, String note) async {
    await _post('/payments/$id/reject', {'note': note});
  }

  // ============================================================
  // AGENCY API
  // ============================================================
  static Future<Map<String, dynamic>> getAgencyStats() async {
    final data = await _get('/agency/stats');
    return data is Map<String, dynamic> ? data : (data['data'] ?? {});
  }
}
