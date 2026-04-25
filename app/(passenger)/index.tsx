import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRideStore } from '../../store/rideStore';
import { useAuthStore } from '../../store/authStore';
import {
  requestLocationPermissions,
  getCurrentPosition,
  startForegroundTracking,
  startBackgroundTracking,
  stopBackgroundTracking,
  reverseGeocode,
} from '../../services/location';
import { Colors } from '../../constants/Colors';
import { SPACING, FONT_SIZE, BORDER_RADIUS, SHADOW, FONT_WEIGHT } from '../../constants/Theme';
import { DEFAULT_MAP_REGION, RIDE_STATUS } from '../../constants/Config';
import type { Coordinates } from '../../types';

export default function PassengerHomeScreen() {
  const mapRef = useRef<MapView>(null);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [dropoffCoords, setDropoffCoords] = useState<Coordinates | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [locationSub, setLocationSub] = useState<{ remove: () => void } | null>(null);

  const { activeRequest, activeRide, isRequesting, requestRide, cancelRide } = useRideStore();
  const user = useAuthStore((s) => s.user);

  // ─── Init location ──────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const granted = await requestLocationPermissions();
      if (!granted) {
        Alert.alert(
          'Location required',
          'Please enable location services to use Paired.',
          [{ text: 'OK' }]
        );
        setIsLoadingLocation(false);
        return;
      }

      const pos = await getCurrentPosition();
      if (pos) {
        setUserLocation(pos);
        const address = await reverseGeocode(pos);
        setPickupAddress(address);
        mapRef.current?.animateToRegion({
          ...pos,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      }
      setIsLoadingLocation(false);

      const sub = await startForegroundTracking((coords) => {
        setUserLocation(coords);
      });
      setLocationSub(sub);
    })();

    return () => {
      locationSub?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Start background tracking when a ride is active
  useEffect(() => {
    if (activeRide && activeRide.status === RIDE_STATUS.IN_PROGRESS) {
      startBackgroundTracking(setUserLocation);
    } else {
      stopBackgroundTracking();
    }
  }, [activeRide]);

  // ─── Handlers ───────────────────────────────────────────────────────────────

  const handleRequestRide = async () => {
    if (!userLocation) {
      Alert.alert('No location', 'Waiting for your location…');
      return;
    }
    if (!dropoffAddress.trim()) {
      Alert.alert('Missing destination', 'Please enter a destination.');
      return;
    }
    if (!dropoffCoords) {
      Alert.alert('Select destination', 'Tap on the map to set your drop-off point.');
      return;
    }
    await requestRide(
      userLocation,
      pickupAddress,
      dropoffCoords,
      dropoffAddress
    );
  };

  const handleMapPress = async (e: { nativeEvent: { coordinate: Coordinates } }) => {
    if (activeRequest || activeRide) return;
    const coords = e.nativeEvent.coordinate;
    setDropoffCoords(coords);
    const address = await reverseGeocode(coords);
    setDropoffAddress(address);
  };

  const handleCancelRide = () => {
    Alert.alert(
      'Cancel ride?',
      'Are you sure you want to cancel?',
      [
        { text: 'No', style: 'cancel' },
        { text: 'Yes, cancel', style: 'destructive', onPress: () => cancelRide('Passenger cancelled') },
      ]
    );
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  const rideStatus = activeRide?.status ?? activeRequest?.status;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={DEFAULT_MAP_REGION}
        showsUserLocation
        showsMyLocationButton={false}
        onPress={handleMapPress}
      >
        {dropoffCoords && (
          <Marker
            coordinate={dropoffCoords}
            pinColor={Colors.accent}
            title="Drop-off"
            description={dropoffAddress}
          />
        )}
        {activeRide?.driver && (
          <Marker
            coordinate={activeRide.driver.vehicle ? { latitude: 0, longitude: 0 } : userLocation ?? DEFAULT_MAP_REGION}
            title={`Driver: ${activeRide.driver.name}`}
          >
            <View style={styles.driverMarker}>
              <Text style={styles.driverMarkerText}>🚌</Text>
            </View>
          </Marker>
        )}
      </MapView>

      {/* My location button */}
      <TouchableOpacity
        style={styles.myLocationBtn}
        onPress={() => {
          if (userLocation) {
            mapRef.current?.animateToRegion({
              ...userLocation,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            });
          }
        }}
        accessibilityLabel="Center on my location"
      >
        <Ionicons name="navigate" size={22} color={Colors.primary} />
      </TouchableOpacity>

      {/* Bottom sheet */}
      <View style={styles.bottomSheet}>
        {isLoadingLocation ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={Colors.primary} />
            <Text style={styles.loadingText}>Getting your location…</Text>
          </View>
        ) : rideStatus ? (
          /* Active ride card */
          <View>
            <Text style={styles.sheetTitle}>Ride Status</Text>
            <RideStatusCard status={rideStatus} ride={activeRide} request={activeRequest} />
            {(rideStatus === RIDE_STATUS.REQUESTED || rideStatus === RIDE_STATUS.ACCEPTED) && (
              <TouchableOpacity style={styles.cancelButton} onPress={handleCancelRide}>
                <Text style={styles.cancelButtonText}>Cancel Ride</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          /* Booking form */
          <View>
            <Text style={styles.sheetTitle}>Book a Ride</Text>
            <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0]} 👋</Text>

            <View style={styles.addressRow}>
              <View style={[styles.dotLine, { backgroundColor: Colors.success }]} />
              <View style={styles.addressInputWrap}>
                <Text style={styles.addressLabel}>Pickup</Text>
                <TextInput
                  style={styles.addressInput}
                  value={pickupAddress}
                  onChangeText={setPickupAddress}
                  placeholder="Your current location"
                  placeholderTextColor={Colors.text.disabled}
                />
              </View>
            </View>

            <View style={styles.addressRow}>
              <View style={[styles.dotLine, { backgroundColor: Colors.accent }]} />
              <View style={styles.addressInputWrap}>
                <Text style={styles.addressLabel}>Drop-off</Text>
                <TextInput
                  style={styles.addressInput}
                  value={dropoffAddress}
                  onChangeText={setDropoffAddress}
                  placeholder="Tap map or type destination"
                  placeholderTextColor={Colors.text.disabled}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.bookButton, (isRequesting || !dropoffCoords) && styles.bookButtonDisabled]}
              onPress={handleRequestRide}
              disabled={isRequesting || !dropoffCoords}
              accessibilityRole="button"
              accessibilityLabel="Request bus"
            >
              {isRequesting ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <>
                  <Ionicons name="bus-outline" size={20} color={Colors.white} />
                  <Text style={styles.bookButtonText}>Request Bus</Text>
                </>
              )}
            </TouchableOpacity>

            {!dropoffCoords && (
              <Text style={styles.hint}>👆 Tap on the map to set your destination</Text>
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

// ─── Ride status card ─────────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, { emoji: string; label: string; color: string }> = {
  requested: { emoji: '🔍', label: 'Looking for a driver…', color: Colors.warning },
  accepted: { emoji: '✅', label: 'Driver accepted your ride!', color: Colors.success },
  driver_en_route: { emoji: '🚌', label: 'Driver is on the way', color: Colors.info },
  arrived: { emoji: '📍', label: 'Driver has arrived!', color: Colors.success },
  in_progress: { emoji: '🛣️', label: 'Ride in progress', color: Colors.primary },
  completed: { emoji: '🎉', label: 'Ride completed!', color: Colors.success },
  cancelled: { emoji: '❌', label: 'Ride cancelled', color: Colors.error },
  no_drivers: { emoji: '😔', label: 'No drivers available', color: Colors.error },
};

function RideStatusCard({ status, ride, request }: { status: string; ride: any; request: any }) {
  const info = STATUS_LABELS[status] ?? { emoji: '…', label: status, color: Colors.text.secondary };
  return (
    <View style={[statusStyles.card, { borderLeftColor: info.color }]}>
      <Text style={statusStyles.emoji}>{info.emoji}</Text>
      <Text style={[statusStyles.label, { color: info.color }]}>{info.label}</Text>
      {ride?.driver && (
        <Text style={statusStyles.driverName}>Driver: {ride.driver.name}</Text>
      )}
      {request?.estimatedPickupTime != null && (
        <Text style={statusStyles.eta}>ETA: ~{request.estimatedPickupTime} min</Text>
      )}
    </View>
  );
}

const statusStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    marginBottom: SPACING.md,
  },
  emoji: { fontSize: 28, marginBottom: SPACING.xs },
  label: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold },
  driverName: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary, marginTop: SPACING.xs },
  eta: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary },
});

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  map: { flex: 1 },
  myLocationBtn: {
    position: 'absolute',
    right: SPACING.md,
    top: 80,
    backgroundColor: Colors.white,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOW.md,
  },
  driverMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverMarkerText: { fontSize: 22 },
  bottomSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    ...SHADOW.lg,
  },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md },
  loadingText: { color: Colors.text.secondary, fontSize: FONT_SIZE.sm },
  sheetTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: FONT_WEIGHT.bold,
    color: Colors.text.primary,
    marginBottom: SPACING.xs,
  },
  greeting: {
    fontSize: FONT_SIZE.sm,
    color: Colors.text.secondary,
    marginBottom: SPACING.md,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  dotLine: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: SPACING.sm,
  },
  addressInputWrap: { flex: 1 },
  addressLabel: {
    fontSize: FONT_SIZE.xs,
    color: Colors.text.secondary,
    marginBottom: 2,
    fontWeight: FONT_WEIGHT.medium,
  },
  addressInput: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    fontSize: FONT_SIZE.sm,
    color: Colors.text.primary,
    backgroundColor: Colors.background,
  },
  bookButton: {
    backgroundColor: Colors.primary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  bookButtonDisabled: { opacity: 0.5 },
  bookButtonText: {
    color: Colors.white,
    fontWeight: FONT_WEIGHT.bold,
    fontSize: FONT_SIZE.md,
  },
  hint: {
    textAlign: 'center',
    color: Colors.text.secondary,
    fontSize: FONT_SIZE.xs,
    marginTop: SPACING.sm,
  },
  cancelButton: {
    borderWidth: 1.5,
    borderColor: Colors.error,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: Colors.error,
    fontWeight: FONT_WEIGHT.semibold,
    fontSize: FONT_SIZE.md,
  },
});
