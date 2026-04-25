import React, { useRef, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRideStore } from '../../store/rideStore';
import { Colors } from '../../constants/Colors';
import { SPACING, FONT_SIZE, BORDER_RADIUS, SHADOW, FONT_WEIGHT } from '../../constants/Theme';
import { RIDE_STATUS, DEFAULT_MAP_REGION } from '../../constants/Config';
import { getCurrentPosition } from '../../services/location';
import type { Coordinates } from '../../types';

export default function ActiveRideScreen() {
  const mapRef = useRef<MapView>(null);
  const { activeRide, isLoading, startRide, completeRide } = useRideStore();
  const [driverLocation, setDriverLocation] = useState<Coordinates | null>(null);

  useEffect(() => {
    (async () => {
      const pos = await getCurrentPosition();
      if (pos) setDriverLocation(pos);
    })();
  }, []);

  // Focus map on pickup / dropoff
  useEffect(() => {
    if (!activeRide) return;
    const coords = [
      activeRide.pickupLocation.coordinates,
      activeRide.dropoffLocation.coordinates,
    ];
    if (driverLocation) coords.push(driverLocation);
    mapRef.current?.fitToCoordinates(coords, {
      edgePadding: { top: 80, right: 40, bottom: 200, left: 40 },
      animated: true,
    });
  }, [activeRide, driverLocation]);

  if (!activeRide) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🗺️</Text>
          <Text style={styles.emptyTitle}>No active ride</Text>
          <Text style={styles.emptyText}>Accept a ride request from the Dashboard tab.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const status = activeRide.status;
  const canStart = status === RIDE_STATUS.ARRIVED;
  const canComplete = status === RIDE_STATUS.IN_PROGRESS;

  const handleStart = () => {
    Alert.alert('Start ride?', 'Confirm you have picked up the passenger.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Start', onPress: startRide },
    ]);
  };

  const handleComplete = () => {
    Alert.alert('Complete ride?', 'Confirm the ride is complete and the passenger has arrived.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Complete', onPress: completeRide },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={DEFAULT_MAP_REGION}
      >
        {/* Driver marker */}
        {driverLocation && (
          <Marker coordinate={driverLocation} title="Your location">
            <View style={styles.driverMarker}>
              <Text style={styles.driverMarkerText}>🚌</Text>
            </View>
          </Marker>
        )}

        {/* Pickup */}
        <Marker
          coordinate={activeRide.pickupLocation.coordinates}
          title="Pickup"
          description={activeRide.pickupLocation.formattedAddress}
          pinColor={Colors.success}
        />

        {/* Dropoff */}
        <Marker
          coordinate={activeRide.dropoffLocation.coordinates}
          title="Drop-off"
          description={activeRide.dropoffLocation.formattedAddress}
          pinColor={Colors.accent}
        />

        {/* Route line */}
        {driverLocation && (
          <Polyline
            coordinates={[
              driverLocation,
              status === RIDE_STATUS.DRIVER_EN_ROUTE || status === RIDE_STATUS.ACCEPTED
                ? activeRide.pickupLocation.coordinates
                : activeRide.dropoffLocation.coordinates,
            ]}
            strokeColor={Colors.primary}
            strokeWidth={3}
            lineDashPattern={[6, 4]}
          />
        )}
      </MapView>

      {/* Ride info panel */}
      <View style={styles.panel}>
        <View style={styles.passengerRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {activeRide.passenger?.name?.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.passengerInfo}>
            <Text style={styles.passengerName}>{activeRide.passenger?.name}</Text>
            {activeRide.accessibilityNeeds?.length > 0 && (
              <Text style={styles.accessNote}>
                ♿ {activeRide.accessibilityNeeds.join(', ')}
              </Text>
            )}
          </View>
          <View style={[styles.statusPill, { backgroundColor: getStatusColor(status) + '20' }]}>
            <Text style={[styles.statusPillText, { color: getStatusColor(status) }]}>
              {status.replace('_', ' ')}
            </Text>
          </View>
        </View>

        <View style={styles.locationBox}>
          <LocationLine
            dot={Colors.success}
            icon="ellipse"
            label="Pickup"
            address={activeRide.pickupLocation.formattedAddress}
          />
          <View style={styles.divider} />
          <LocationLine
            dot={Colors.accent}
            icon="location"
            label="Drop-off"
            address={activeRide.dropoffLocation.formattedAddress}
          />
        </View>

        {canStart && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.success }]}
            onPress={handleStart}
            disabled={isLoading}
            accessibilityLabel="Start ride"
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <>
                <Ionicons name="play-circle-outline" size={22} color={Colors.white} />
                <Text style={styles.actionBtnText}>Passenger On Board – Start Ride</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {canComplete && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.primary }]}
            onPress={handleComplete}
            disabled={isLoading}
            accessibilityLabel="Complete ride"
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={22} color={Colors.white} />
                <Text style={styles.actionBtnText}>Complete Ride</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

function LocationLine({
  icon,
  dot,
  label,
  address,
}: {
  icon: string;
  dot: string;
  label: string;
  address: string;
}) {
  return (
    <View style={locStyles.row}>
      <Ionicons name={icon as any} size={12} color={dot} />
      <View>
        <Text style={locStyles.label}>{label}</Text>
        <Text style={locStyles.address} numberOfLines={1}>
          {address}
        </Text>
      </View>
    </View>
  );
}

function getStatusColor(status: string) {
  const map: Record<string, string> = {
    accepted: Colors.success,
    driver_en_route: Colors.info,
    arrived: Colors.warning,
    in_progress: Colors.primary,
    completed: Colors.success,
  };
  return map[status] ?? Colors.text.secondary;
}

const locStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  label: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary },
  address: { fontSize: FONT_SIZE.sm, color: Colors.text.primary, maxWidth: '95%' },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  map: { flex: 1 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  emptyEmoji: { fontSize: 52, marginBottom: SPACING.md },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: Colors.text.primary },
  emptyText: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary, textAlign: 'center', marginTop: SPACING.xs },
  panel: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    ...SHADOW.lg,
  },
  passengerRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.md },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: FONT_WEIGHT.bold, color: Colors.white },
  passengerInfo: { flex: 1 },
  passengerName: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: Colors.text.primary },
  accessNote: { fontSize: FONT_SIZE.xs, color: Colors.accent, marginTop: 2 },
  statusPill: { paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: BORDER_RADIUS.full },
  statusPillText: { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.bold, textTransform: 'uppercase' },
  locationBox: {
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 4 },
  driverMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverMarkerText: { fontSize: 20 },
  actionBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  actionBtnText: { color: Colors.white, fontWeight: FONT_WEIGHT.bold, fontSize: FONT_SIZE.md },
});
