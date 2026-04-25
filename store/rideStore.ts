/**
 * Ride store – passenger and driver ride lifecycle management.
 */
import { create } from 'zustand';
import { passengerApi, driverApi } from '../services/api';
import type { Ride, RideRequest, Coordinates, Address } from '../types';

interface RideState {
  // Passenger
  activeRequest: RideRequest | null;
  activeRide: Ride | null;
  rideHistory: Ride[];
  isRequesting: boolean;

  // Driver
  pendingRequest: RideRequest | null;

  // Shared
  isLoading: boolean;
  error: string | null;

  // Passenger actions
  requestRide: (
    pickupCoordinates: Coordinates,
    pickupAddress: string,
    dropoffCoordinates: Coordinates,
    dropoffAddress: string,
    notes?: string
  ) => Promise<void>;
  cancelRide: (reason?: string) => Promise<void>;
  loadRideHistory: () => Promise<void>;
  rateRide: (rideId: string, rating: number, comment?: string) => Promise<void>;

  // Driver actions
  acceptRide: (rideId: string) => Promise<void>;
  declineRide: (rideId: string) => Promise<void>;
  startRide: () => Promise<void>;
  completeRide: () => Promise<void>;

  // Shared actions
  setActiveRide: (ride: Ride | null) => void;
  setPendingRequest: (request: RideRequest | null) => void;
  clearError: () => void;
}

export const useRideStore = create<RideState>((set, get) => ({
  activeRequest: null,
  activeRide: null,
  rideHistory: [],
  isRequesting: false,
  pendingRequest: null,
  isLoading: false,
  error: null,

  requestRide: async (pickupCoordinates, pickupAddress, dropoffCoordinates, dropoffAddress, notes) => {
    set({ isRequesting: true, error: null });
    try {
      const { data: res } = await passengerApi.requestRide({
        pickupCoordinates,
        pickupAddress,
        dropoffCoordinates,
        dropoffAddress,
        notes,
      });
      set({ activeRequest: res.data, isRequesting: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to request ride.';
      set({ isRequesting: false, error: msg });
    }
  },

  cancelRide: async (reason) => {
    const { activeRequest, activeRide } = get();
    const rideId = activeRequest?.id ?? activeRide?.id;
    if (!rideId) return;
    set({ isLoading: true });
    try {
      await passengerApi.cancelRide(rideId, reason);
      set({ activeRequest: null, activeRide: null, isLoading: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to cancel ride.';
      set({ isLoading: false, error: msg });
    }
  },

  loadRideHistory: async () => {
    set({ isLoading: true });
    try {
      const { data: res } = await passengerApi.getRideHistory();
      set({ rideHistory: res.data.items, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  rateRide: async (rideId, rating, comment) => {
    try {
      await passengerApi.rateRide(rideId, rating, comment);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to submit rating.';
      set({ error: msg });
    }
  },

  acceptRide: async (rideId) => {
    set({ isLoading: true });
    try {
      const { data: res } = await driverApi.acceptRide(rideId);
      set({ activeRide: res.data, pendingRequest: null, isLoading: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to accept ride.';
      set({ isLoading: false, error: msg });
    }
  },

  declineRide: async (rideId) => {
    try {
      await driverApi.declineRide(rideId);
      set({ pendingRequest: null });
    } catch {
      set({ pendingRequest: null });
    }
  },

  startRide: async () => {
    const rideId = get().activeRide?.id;
    if (!rideId) return;
    set({ isLoading: true });
    try {
      const { data: res } = await driverApi.startRide(rideId);
      set({ activeRide: res.data, isLoading: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to start ride.';
      set({ isLoading: false, error: msg });
    }
  },

  completeRide: async () => {
    const rideId = get().activeRide?.id;
    if (!rideId) return;
    set({ isLoading: true });
    try {
      const { data: res } = await driverApi.completeRide(rideId);
      const completedRide = res.data;
      set((state) => ({
        activeRide: null,
        rideHistory: [completedRide, ...state.rideHistory],
        isLoading: false,
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to complete ride.';
      set({ isLoading: false, error: msg });
    }
  },

  setActiveRide: (ride) => set({ activeRide: ride }),
  setPendingRequest: (request) => set({ pendingRequest: request }),
  clearError: () => set({ error: null }),
}));
