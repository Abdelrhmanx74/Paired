import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRideStore } from '../../store/rideStore';
import { useAuthStore } from '../../store/authStore';
import { driverApi } from '../../services/api';
import {
  requestLocationPermissions,
  getCurrentPosition,
  startBackgroundTracking,
  stopBackgroundTracking,
} from '../../services/location';
import { registerBackgroundFetch, unregisterBackgroundFetch } from '../../services/backgroundFetch';
import { subscribeToNotifications } from '../../services/notifications';
import { Colors } from '../../constants/Colors';
import { SPACING, FONT_SIZE, BORDER_RADIUS, SHADOW, FONT_WEIGHT } from '../../constants/Theme';
import type { DriverProfile } from '../../types';
import type { Coordinates } from '../../types';

export default function DriverDashboard() {
  const user = useAuthStore((s) => s.user) as DriverProfile | null;
  const { pendingRequest, setPendingRequest, acceptRide, declineRide } = useRideStore();
  const [isOnDuty, setIsOnDuty] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [driverLocation, setDriverLocation] = useState<Coordinates | null>(null);

  // Subscribe to push notifications
  useEffect(() => {
    const unsub = subscribeToNotifications((data) => {
      if (data.type === 'ride_request') {
        fetchPendingRide();
      }
    });
    return unsub;
  }, []);

  // Periodically update location while on duty
  useEffect(() => {
    if (!isOnDuty) return;
    const interval = setInterval(() => {
      if (driverLocation) {
        driverApi.updateLocation(driverLocation).catch(() => {});
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [isOnDuty, driverLocation]);

  const fetchPendingRide = async () => {
    try {
      const { data: res } = await driverApi.getActiveRideRequest();
      setPendingRequest(res.data);
    } catch {
      // ignore
    }
  };

  const handleToggleDuty = async (value: boolean) => {
    setIsToggling(true);
    try {
      if (value) {
        const granted = await requestLocationPermissions();
        if (!granted) {
          Alert.alert('Location required', 'Please enable location to go on duty.');
          return;
        }
        await driverApi.setOnlineStatus(true);
        await registerBackgroundFetch();
        const pos = await getCurrentPosition();
        if (pos) setDriverLocation(pos);
        await startBackgroundTracking(setDriverLocation);
        setIsOnDuty(true);
        fetchPendingRide();
      } else {
        await driverApi.setOnlineStatus(false);
        await unregisterBackgroundFetch();
        await stopBackgroundTracking();
        setPendingRequest(null);
        setIsOnDuty(false);
      }
    } catch (err) {
      Alert.alert('Error', 'Could not change duty status. Please try again.');
    } finally {
      setIsToggling(false);
    }
  };

  const handleAccept = async () => {
    if (!pendingRequest) return;
    await acceptRide(pendingRequest.id);
  };

  const handleDecline = async () => {
    if (!pendingRequest) return;
    await declineRide(pendingRequest.id);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0]} 👋</Text>
            <Text style={styles.subtitle}>Driver Dashboard</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: isOnDuty ? Colors.success + '20' : Colors.border }]}>
            <View style={[styles.statusDot, { backgroundColor: isOnDuty ? Colors.success : Colors.text.disabled }]} />
            <Text style={[styles.statusText, { color: isOnDuty ? Colors.success : Colors.text.secondary }]}>
              {isOnDuty ? 'On Duty' : 'Off Duty'}
            </Text>
          </View>
        </View>

        {/* Duty toggle */}
        <View style={styles.card}>
          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.cardTitle}>Go {isOnDuty ? 'Off' : 'On'} Duty</Text>
              <Text style={styles.cardSubtitle}>
                {isOnDuty
                  ? 'You are accepting ride requests'
                  : 'Toggle on to start receiving requests'}
              </Text>
            </View>
            {isToggling ? (
              <ActivityIndicator color={Colors.primary} />
            ) : (
              <Switch
                value={isOnDuty}
                onValueChange={handleToggleDuty}
                trackColor={{ false: Colors.border, true: Colors.primary + '60' }}
                thumbColor={isOnDuty ? Colors.primary : Colors.text.disabled}
                accessibilityLabel="Toggle duty status"
              />
            )}
          </View>
        </View>

        {/* Pending ride request */}
        {pendingRequest && (
          <View style={[styles.card, styles.rideRequestCard]}>
            <View style={styles.rideRequestHeader}>
              <Text style={styles.rideRequestTitle}>🚨 New Ride Request</Text>
              <Text style={styles.rideRequestTime}>
                {new Date(pendingRequest.requestedAt).toLocaleTimeString()}
              </Text>
            </View>

            <View style={styles.passengerInfo}>
              <View style={styles.passengerAvatar}>
                <Text style={styles.passengerInitial}>
                  {pendingRequest.passenger?.name?.charAt(0).toUpperCase() ?? '?'}
                </Text>
              </View>
              <View>
                <Text style={styles.passengerName}>{pendingRequest.passenger?.name}</Text>
                {pendingRequest.accessibilityNeeds?.length > 0 && (
                  <Text style={styles.accessibilityNote}>
                    ♿ {pendingRequest.accessibilityNeeds.join(', ')}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.locationInfo}>
              <View style={styles.locRow}>
                <Ionicons name="ellipse" size={10} color={Colors.success} />
                <Text style={styles.locText} numberOfLines={1}>
                  {pendingRequest.pickupLocation.formattedAddress}
                </Text>
              </View>
              <View style={[styles.locRow, { marginTop: 6 }]}>
                <Ionicons name="location" size={12} color={Colors.accent} />
                <Text style={styles.locText} numberOfLines={1}>
                  {pendingRequest.dropoffLocation.formattedAddress}
                </Text>
              </View>
            </View>

            {pendingRequest.notes ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteLabel}>Notes from passenger:</Text>
                <Text style={styles.noteText}>{pendingRequest.notes}</Text>
              </View>
            ) : null}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.declineBtn}
                onPress={handleDecline}
                accessibilityLabel="Decline ride"
              >
                <Ionicons name="close" size={20} color={Colors.error} />
                <Text style={styles.declineBtnText}>Decline</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.acceptBtn}
                onPress={handleAccept}
                accessibilityLabel="Accept ride"
              >
                <Ionicons name="checkmark" size={20} color={Colors.white} />
                <Text style={styles.acceptBtnText}>Accept</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Empty state when on duty but no request */}
        {isOnDuty && !pendingRequest && (
          <View style={styles.waitingCard}>
            <Text style={styles.waitingEmoji}>🔍</Text>
            <Text style={styles.waitingTitle}>Waiting for requests…</Text>
            <Text style={styles.waitingText}>
              You'll receive a notification when a passenger needs a ride.
            </Text>
          </View>
        )}

        {/* Vehicle info */}
        {user && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Vehicle</Text>
            <Text style={styles.vehicleLine}>
              {(user as any).vehicle
                ? `${(user as any).vehicle.make} ${(user as any).vehicle.model} · ${(user as any).vehicle.plate}`
                : 'No vehicle assigned'}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  greeting: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: Colors.text.primary },
  subtitle: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOW.sm,
  },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: Colors.text.primary },
  cardSubtitle: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary, marginTop: 2 },
  rideRequestCard: { borderLeftWidth: 4, borderLeftColor: Colors.accent },
  rideRequestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  rideRequestTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: Colors.text.primary },
  rideRequestTime: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary },
  passengerInfo: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  passengerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  passengerInitial: { fontSize: 20, fontWeight: FONT_WEIGHT.bold, color: Colors.white },
  passengerName: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semibold, color: Colors.text.primary },
  accessibilityNote: { fontSize: FONT_SIZE.xs, color: Colors.accent, marginTop: 2 },
  locationInfo: {
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  locText: { flex: 1, fontSize: FONT_SIZE.sm, color: Colors.text.primary },
  noteBox: {
    backgroundColor: Colors.info + '15',
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  noteLabel: { fontSize: FONT_SIZE.xs, color: Colors.info, fontWeight: FONT_WEIGHT.semibold },
  noteText: { fontSize: FONT_SIZE.sm, color: Colors.text.primary, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: SPACING.sm },
  declineBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: Colors.error,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
  },
  declineBtnText: { color: Colors.error, fontWeight: FONT_WEIGHT.semibold },
  acceptBtn: {
    flex: 2,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
  },
  acceptBtnText: { color: Colors.white, fontWeight: FONT_WEIGHT.bold },
  waitingCard: {
    backgroundColor: Colors.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    alignItems: 'center',
    ...SHADOW.sm,
  },
  waitingEmoji: { fontSize: 40, marginBottom: SPACING.sm },
  waitingTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: Colors.text.primary },
  waitingText: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary, textAlign: 'center', marginTop: SPACING.xs },
  vehicleLine: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary, marginTop: SPACING.xs },
});
