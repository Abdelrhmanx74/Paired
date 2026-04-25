import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRideStore } from '../../store/rideStore';
import { Colors } from '../../constants/Colors';
import { SPACING, FONT_SIZE, BORDER_RADIUS, SHADOW, FONT_WEIGHT } from '../../constants/Theme';
import { RIDE_STATUS } from '../../constants/Config';
import type { Ride } from '../../types';

export default function HistoryScreen() {
  const { rideHistory, isLoading, loadRideHistory, rateRide } = useRideStore();

  useEffect(() => {
    loadRideHistory();
  }, []);

  const renderItem = ({ item }: { item: Ride }) => (
    <RideCard ride={item} onRate={rateRide} />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Ride History</Text>

      {isLoading && rideHistory.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : rideHistory.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyEmoji}>🚌</Text>
          <Text style={styles.emptyTitle}>No rides yet</Text>
          <Text style={styles.emptyText}>Your completed rides will appear here.</Text>
        </View>
      ) : (
        <FlatList
          data={rideHistory}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

function RideCard({ ride, onRate }: { ride: Ride; onRate: (id: string, rating: number) => void }) {
  const isCompleted = ride.status === RIDE_STATUS.COMPLETED;
  const date = new Date(ride.requestedAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const statusColor =
    ride.status === RIDE_STATUS.COMPLETED
      ? Colors.success
      : ride.status === RIDE_STATUS.CANCELLED
      ? Colors.error
      : Colors.text.secondary;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.date}>{date}</Text>
        <Text style={[styles.status, { color: statusColor }]}>
          {ride.status.replace('_', ' ').toUpperCase()}
        </Text>
      </View>

      <View style={styles.locationRow}>
        <Ionicons name="ellipse" size={10} color={Colors.success} />
        <Text style={styles.address} numberOfLines={1}>
          {ride.pickupLocation.formattedAddress}
        </Text>
      </View>
      <View style={[styles.locationRow, { marginTop: 4 }]}>
        <Ionicons name="location" size={12} color={Colors.accent} />
        <Text style={styles.address} numberOfLines={1}>
          {ride.dropoffLocation.formattedAddress}
        </Text>
      </View>

      {ride.driver && (
        <Text style={styles.driverName}>Driver: {ride.driver.name}</Text>
      )}

      {ride.duration != null && ride.distance != null && (
        <View style={styles.statsRow}>
          <StatPill icon="time-outline" value={`${ride.duration} min`} />
          <StatPill icon="speedometer-outline" value={`${ride.distance.toFixed(1)} km`} />
          {ride.fare != null && <StatPill icon="cash-outline" value={`EGP ${ride.fare}`} />}
        </View>
      )}

      {isCompleted && !ride.rating && (
        <View style={styles.ratingRow}>
          <Text style={styles.ratePrompt}>Rate this ride:</Text>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity
              key={star}
              onPress={() => onRate(ride.id, star)}
              accessibilityLabel={`Rate ${star} stars`}
            >
              <Text style={styles.star}>⭐</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {ride.rating && (
        <Text style={styles.rated}>Your rating: {'⭐'.repeat(ride.rating.rating)}</Text>
      )}
    </View>
  );
}

function StatPill({ icon, value }: { icon: string; value: string }) {
  return (
    <View style={styles.pill}>
      <Ionicons name={icon as any} size={12} color={Colors.text.secondary} />
      <Text style={styles.pillText}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: {
    fontSize: FONT_SIZE.xl,
    fontWeight: FONT_WEIGHT.bold,
    color: Colors.text.primary,
    padding: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  emptyEmoji: { fontSize: 48, marginBottom: SPACING.md },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontWeight: FONT_WEIGHT.bold, color: Colors.text.primary },
  emptyText: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary, marginTop: SPACING.xs, textAlign: 'center' },
  list: { padding: SPACING.md, gap: SPACING.md },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOW.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.sm },
  date: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary },
  status: { fontSize: FONT_SIZE.xs, fontWeight: FONT_WEIGHT.bold },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  address: { flex: 1, fontSize: FONT_SIZE.sm, color: Colors.text.primary },
  driverName: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary, marginTop: SPACING.sm },
  statsRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm, flexWrap: 'wrap' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.background,
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  pillText: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: SPACING.xs },
  ratePrompt: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary },
  star: { fontSize: 20 },
  rated: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary, marginTop: SPACING.xs },
});
