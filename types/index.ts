import { USER_ROLE, RIDE_STATUS, ACCESSIBILITY_NEEDS } from '../constants/Config';

// ─── User ────────────────────────────────────────────────────────────────────

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export type AccessibilityNeed = (typeof ACCESSIBILITY_NEEDS)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarUrl?: string;
  isVerified: boolean;
  createdAt: string;
}

export interface PassengerProfile extends User {
  role: 'passenger';
  accessibilityNeeds: AccessibilityNeed[];
  emergencyContact?: EmergencyContact;
  homeAddress?: Address;
  rating: number;
  totalRides: number;
}

export interface DriverProfile extends User {
  role: 'driver';
  licenseNumber: string;
  vehicleId: string;
  vehicle: Vehicle;
  status: DriverStatus;
  rating: number;
  totalRides: number;
  isOnDuty: boolean;
}

export type DriverStatus = 'available' | 'busy' | 'offline' | 'in_ride';

export interface EmergencyContact {
  name: string;
  phone: string;
  relationship: string;
}

// ─── Vehicle ─────────────────────────────────────────────────────────────────

export interface Vehicle {
  id: string;
  driverId: string;
  make: string;
  model: string;
  year: number;
  plate: string;
  color: string;
  capacity: number;
  accessibilityFeatures: VehicleAccessibilityFeature[];
  isActive: boolean;
}

export type VehicleAccessibilityFeature =
  | 'wheelchair_ramp'
  | 'wheelchair_lift'
  | 'foldable_seats'
  | 'grab_handles'
  | 'hearing_loop'
  | 'visual_aids';

// ─── Location / Address ───────────────────────────────────────────────────────

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Address {
  id?: string;
  label?: string;
  formattedAddress: string;
  coordinates: Coordinates;
}

// ─── Ride ─────────────────────────────────────────────────────────────────────

export type RideStatus = (typeof RIDE_STATUS)[keyof typeof RIDE_STATUS];

export interface RideRequest {
  id: string;
  passengerId: string;
  passenger: PassengerProfile;
  pickupLocation: Address;
  dropoffLocation: Address;
  accessibilityNeeds: AccessibilityNeed[];
  notes?: string;
  status: RideStatus;
  requestedAt: string;
  estimatedPickupTime?: number; // minutes
  estimatedFare?: number;
}

export interface Ride extends RideRequest {
  driverId: string;
  driver: DriverProfile;
  acceptedAt: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  fare?: number;
  distance?: number; // km
  duration?: number; // minutes
  rating?: RideRating;
}

export interface RideRating {
  rideId: string;
  rating: number; // 1–5
  comment?: string;
  ratedAt: string;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // unix timestamp
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  accessibilityNeeds?: AccessibilityNeed[];
}

// ─── API helpers ─────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

// ─── Notifications ───────────────────────────────────────────────────────────

export interface PushNotificationData {
  type: 'ride_request' | 'ride_accepted' | 'driver_arrived' | 'ride_completed' | 'ride_cancelled';
  rideId?: string;
  message?: string;
}
