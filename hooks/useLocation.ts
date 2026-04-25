/**
 * useLocation – React hook that provides the current device location
 * and handles permission requests.
 */
import { useEffect, useState, useRef } from 'react';
import type { LocationSubscription } from 'expo-location';
import {
  requestLocationPermissions,
  getCurrentPosition,
  startForegroundTracking,
} from '../services/location';
import type { Coordinates } from '../types';

interface LocationState {
  coordinates: Coordinates | null;
  hasPermission: boolean;
  isLoading: boolean;
  error: string | null;
}

export function useLocation(autoStart = true): LocationState {
  const [state, setState] = useState<LocationState>({
    coordinates: null,
    hasPermission: false,
    isLoading: true,
    error: null,
  });
  const subRef = useRef<LocationSubscription | null>(null);

  useEffect(() => {
    if (!autoStart) {
      setState((s) => ({ ...s, isLoading: false }));
      return;
    }

    let cancelled = false;

    (async () => {
      const granted = await requestLocationPermissions();
      if (cancelled) return;
      if (!granted) {
        setState({ coordinates: null, hasPermission: false, isLoading: false, error: 'Location permission denied.' });
        return;
      }

      const pos = await getCurrentPosition();
      if (cancelled) return;
      setState({ coordinates: pos, hasPermission: true, isLoading: false, error: null });

      const sub = await startForegroundTracking((coords) => {
        if (!cancelled) setState((s) => ({ ...s, coordinates: coords }));
      });
      subRef.current = sub;
    })();

    return () => {
      cancelled = true;
      subRef.current?.remove();
    };
  }, [autoStart]);

  return state;
}
