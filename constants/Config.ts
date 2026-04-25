// Background task identifiers
export const BACKGROUND_LOCATION_TASK = 'background-location-task';
export const BACKGROUND_FETCH_TASK = 'background-fetch-task';

// API endpoints base (replace with your actual API URL)
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://api.paired.app/v1';

// Map defaults
export const DEFAULT_MAP_REGION = {
  latitude: 30.0444,
  longitude: 31.2357, // Cairo, Egypt
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

// Location update intervals (milliseconds)
export const LOCATION_UPDATE_INTERVAL = 5000;  // 5 seconds while active
export const BACKGROUND_UPDATE_INTERVAL = 15000; // 15 seconds in background

// Ride request timeout
export const RIDE_REQUEST_TIMEOUT = 60000; // 60 seconds

// Maximum passenger distance to show drivers (meters)
export const MAX_NEARBY_DISTANCE_METERS = 5000; // 5 km

// Pagination
export const PAGE_SIZE = 20;

// Accessibility levels
export const ACCESSIBILITY_NEEDS = [
  'Wheelchair',
  'Walker / Cane',
  'Vision impaired',
  'Hearing impaired',
  'Cognitive support needed',
  'Stretcher',
  'Other',
] as const;

// Ride statuses
export const RIDE_STATUS = {
  REQUESTED: 'requested',
  ACCEPTED: 'accepted',
  DRIVER_EN_ROUTE: 'driver_en_route',
  ARRIVED: 'arrived',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_DRIVERS: 'no_drivers',
} as const;

// User roles
export const USER_ROLE = {
  PASSENGER: 'passenger',
  DRIVER: 'driver',
  ADMIN: 'admin',
} as const;

// Storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_PROFILE: 'user_profile',
  ONBOARDING_COMPLETE: 'onboarding_complete',
} as const;
