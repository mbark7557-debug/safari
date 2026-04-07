class UserModel {
  final String userId;
  final String username;
  final String email;
  final String role;
  final String? agencyId;
  final String fullName;
  final String? phone;
  final String? bankAccountNumber;
  final String? createdAt;
  final String? profilePicture;

  const UserModel({
    required this.userId,
    required this.username,
    required this.email,
    required this.role,
    this.agencyId,
    required this.fullName,
    this.phone,
    this.bankAccountNumber,
    this.createdAt,
    this.profilePicture,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    const roleMap = {
      'PASSENGER': 'passenger',
      'AGENCY_MANAGER': 'agency_manager',
      'EMPLOYEE': 'employee',
      'ADMIN': 'admin',
    };
    final rawRole = json['role'] as String? ?? 'PASSENGER';
    final mappedRole = roleMap[rawRole] ?? rawRole.toLowerCase();

    return UserModel(
      userId: json['user_id'] ?? json['id'] ?? '',
      username: json['username'] ?? '',
      email: json['email'] ?? '',
      role: mappedRole,
      agencyId: json['agency_id'] ?? json['agencyId'],
      fullName: json['full_name'] ?? json['fullName'] ?? json['username'] ?? '',
      phone: json['phone'],
      bankAccountNumber: json['bankAccountNumber'] ?? json['bankAccount'],
      createdAt: json['created_at'] ?? json['createdAt'],
      profilePicture: json['profile_picture'] ?? json['profilePicture'],
    );
  }

  bool get isAdmin => role == 'admin';
  bool get isAgencyManager => role == 'agency_manager';
  bool get isEmployee => role == 'employee';
  bool get isPassenger => role == 'passenger';
  bool get isStaff => isAdmin || isAgencyManager || isEmployee;
}

class TripModel {
  final String tripId;
  final String busId;
  final String origin;
  final String destination;
  final String departureTime;
  final String arrivalTime;
  final double price;
  final String status;
  final BusModel? bus;
  final AgencyModel? agency;

  const TripModel({
    required this.tripId,
    required this.busId,
    required this.origin,
    required this.destination,
    required this.departureTime,
    required this.arrivalTime,
    required this.price,
    required this.status,
    this.bus,
    this.agency,
  });

  factory TripModel.fromJson(Map<String, dynamic> json) {
    return TripModel(
      tripId: json['trip_id'] ?? '',
      busId: json['bus_id'] ?? '',
      origin: json['origin'] ?? '',
      destination: json['destination'] ?? '',
      departureTime: json['departure_time'] ?? '',
      arrivalTime: json['arrival_time'] ?? '',
      price: (json['price'] ?? 0).toDouble(),
      status: json['status'] ?? 'scheduled',
      bus: json['bus'] != null ? BusModel.fromJson(json['bus']) : null,
      agency: json['agency'] != null ? AgencyModel.fromJson(json['agency']) : null,
    );
  }
}

class BusModel {
  final String busId;
  final String agencyId;
  final String plateNumber;
  final String model;
  final int capacity;
  final String layout;
  final String status;

  const BusModel({
    required this.busId,
    required this.agencyId,
    required this.plateNumber,
    required this.model,
    required this.capacity,
    required this.layout,
    required this.status,
  });

  factory BusModel.fromJson(Map<String, dynamic> json) {
    return BusModel(
      busId: json['bus_id'] ?? '',
      agencyId: json['agency_id'] ?? '',
      plateNumber: json['plate_number'] ?? '---',
      model: json['model'] ?? '',
      capacity: json['capacity'] ?? 45,
      layout: json['layout'] ?? 'standard',
      status: json['status'] ?? 'active',
    );
  }
}

class AgencyModel {
  final String agencyId;
  final String name;
  final String contactPerson;
  final String phoneNumber;
  final String? bankAccountNumber;
  final String? status;

  const AgencyModel({
    required this.agencyId,
    required this.name,
    required this.contactPerson,
    required this.phoneNumber,
    this.bankAccountNumber,
    this.status,
  });

  factory AgencyModel.fromJson(Map<String, dynamic> json) {
    return AgencyModel(
      agencyId: json['agency_id'] ?? json['id'] ?? '',
      name: json['name'] ?? '',
      contactPerson: json['contact_person'] ?? json['managerName'] ?? '',
      phoneNumber: json['phone_number'] ?? json['phone'] ?? '',
      bankAccountNumber: json['bankAccountNumber'],
      status: json['status'],
    );
  }
}

class ReservationModel {
  final String reservationId;
  final String userId;
  final String passengerName;
  final String tripId;
  final String reservationDate;
  final double totalAmount;
  final String status;
  final List<int> seats;
  final String paymentMethod;
  final TripModel? tripDetails;

  const ReservationModel({
    required this.reservationId,
    required this.userId,
    required this.passengerName,
    required this.tripId,
    required this.reservationDate,
    required this.totalAmount,
    required this.status,
    required this.seats,
    required this.paymentMethod,
    this.tripDetails,
  });

  factory ReservationModel.fromJson(Map<String, dynamic> json) {
    return ReservationModel(
      reservationId: json['reservation_id'] ?? json['id'] ?? '',
      userId: json['user_id'] ?? '',
      passengerName: json['passenger_name'] ?? '',
      tripId: json['trip_id'] ?? '',
      reservationDate: json['reservation_date'] ?? '',
      totalAmount: (json['total_amount'] ?? 0).toDouble(),
      status: json['status'] ?? 'pending',
      seats: List<int>.from(json['seats'] ?? []),
      paymentMethod: json['payment_method'] ?? 'electronic',
      tripDetails: json['tripDetails'] != null
          ? TripModel.fromJson(json['tripDetails'])
          : null,
    );
  }
}

class NotificationModel {
  final String id;
  final String userId;
  final String title;
  final String message;
  final String date;
  final bool read;
  final String type;

  const NotificationModel({
    required this.id,
    required this.userId,
    required this.title,
    required this.message,
    required this.date,
    required this.read,
    required this.type,
  });

  factory NotificationModel.fromJson(Map<String, dynamic> json) {
    return NotificationModel(
      id: json['id'] ?? '',
      userId: json['user_id'] ?? '',
      title: json['title'] ?? '',
      message: json['message'] ?? '',
      date: json['date'] ?? '',
      read: json['read'] ?? false,
      type: json['type'] ?? 'system',
    );
  }
}
