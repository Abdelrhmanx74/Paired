import axios, { AxiosInstance, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL, STORAGE_KEYS } from '../constants/Config';
import type {
  ApiResponse,
  AuthTokens,
  LoginPayload,
  RegisterPayload,
  User,
  PassengerProfile,
  DriverProfile,
  RideRequest,
  Ride,
  PaginatedResponse,
  Coordinates,
} from '../types';

// ─── Axios instance ───────────────────────────────────────────────────────────

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Attach access token to every request
api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh token on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = await SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
        if (!refreshToken) throw new Error('No refresh token');
        const { data } = await axios.post<ApiResponse<AuthTokens>>(
          `${API_BASE_URL}/auth/refresh`,
          { refreshToken }
        );
        await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, data.data.accessToken);
        await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, data.data.refreshToken);
        if (originalRequest.headers) {
          (originalRequest.headers as Record<string, string>).Authorization =
            `Bearer ${data.data.accessToken}`;
        }
        return api(originalRequest);
      } catch {
        // Force logout handled by the auth store
        await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN);
        await SecureStore.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth endpoints ───────────────────────────────────────────────────────────

export const authApi = {
  login: (payload: LoginPayload) =>
    api.post<ApiResponse<{ user: User; tokens: AuthTokens }>>('/auth/login', payload),

  register: (payload: RegisterPayload) =>
    api.post<ApiResponse<{ user: User; tokens: AuthTokens }>>('/auth/register', payload),

  logout: () => api.post<ApiResponse<null>>('/auth/logout'),

  refreshToken: (refreshToken: string) =>
    api.post<ApiResponse<AuthTokens>>('/auth/refresh', { refreshToken }),

  getProfile: () => api.get<ApiResponse<User>>('/auth/me'),
};

// ─── Passenger endpoints ──────────────────────────────────────────────────────

export const passengerApi = {
  getProfile: (id: string) => api.get<ApiResponse<PassengerProfile>>(`/passengers/${id}`),

  updateProfile: (id: string, data: Partial<PassengerProfile>) =>
    api.patch<ApiResponse<PassengerProfile>>(`/passengers/${id}`, data),

  requestRide: (payload: {
    pickupCoordinates: Coordinates;
    pickupAddress: string;
    dropoffCoordinates: Coordinates;
    dropoffAddress: string;
    notes?: string;
  }) => api.post<ApiResponse<RideRequest>>('/rides', payload),

  cancelRide: (rideId: string, reason?: string) =>
    api.patch<ApiResponse<Ride>>(`/rides/${rideId}/cancel`, { reason }),

  getRideHistory: (page = 1) =>
    api.get<ApiResponse<PaginatedResponse<Ride>>>(`/rides/history?page=${page}`),

  rateRide: (rideId: string, rating: number, comment?: string) =>
    api.post<ApiResponse<void>>(`/rides/${rideId}/rate`, { rating, comment }),
};

// ─── Driver endpoints ─────────────────────────────────────────────────────────

export const driverApi = {
  getProfile: (id: string) => api.get<ApiResponse<DriverProfile>>(`/drivers/${id}`),

  updateProfile: (id: string, data: Partial<DriverProfile>) =>
    api.patch<ApiResponse<DriverProfile>>(`/drivers/${id}`, data),

  setOnlineStatus: (isOnline: boolean) =>
    api.patch<ApiResponse<DriverProfile>>('/drivers/me/status', { isOnline }),

  updateLocation: (coordinates: Coordinates) =>
    api.patch<ApiResponse<void>>('/drivers/me/location', coordinates),

  getActiveRideRequest: () => api.get<ApiResponse<RideRequest | null>>('/rides/pending'),

  acceptRide: (rideId: string) =>
    api.patch<ApiResponse<Ride>>(`/rides/${rideId}/accept`),

  declineRide: (rideId: string) =>
    api.patch<ApiResponse<void>>(`/rides/${rideId}/decline`),

  startRide: (rideId: string) =>
    api.patch<ApiResponse<Ride>>(`/rides/${rideId}/start`),

  completeRide: (rideId: string) =>
    api.patch<ApiResponse<Ride>>(`/rides/${rideId}/complete`),

  getRideHistory: (page = 1) =>
    api.get<ApiResponse<PaginatedResponse<Ride>>>(`/rides/driver-history?page=${page}`),

  getEarnings: (period: 'today' | 'week' | 'month') =>
    api.get<ApiResponse<{ total: number; rides: number }>>(`/drivers/me/earnings?period=${period}`),
};

export default api;
