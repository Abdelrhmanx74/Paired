import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { Colors } from '../../constants/Colors';
import { SPACING, FONT_SIZE, BORDER_RADIUS, SHADOW, FONT_WEIGHT } from '../../constants/Theme';
import type { DriverProfile } from '../../types';

export default function DriverProfileScreen() {
  const user = useAuthStore((s) => s.user) as DriverProfile | null;
  const logout = useAuthStore((s) => s.logout);
  const isLoading = useAuthStore((s) => s.isLoading);

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  if (!user) return null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitial}>{user.name?.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.role}>🚌 Driver</Text>
          {user.rating > 0 && (
            <View style={styles.ratingRow}>
              <Text>⭐</Text>
              <Text style={styles.rating}>{user.rating.toFixed(1)}</Text>
              <Text style={styles.ratingCount}>({user.totalRides} rides)</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact</Text>
          <InfoRow icon="call-outline" label="Phone" value={user.phone} />
          <InfoRow icon="mail-outline" label="Email" value={user.email} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>License</Text>
          <InfoRow icon="card-outline" label="License #" value={user.licenseNumber ?? '—'} />
        </View>

        {(user as any).vehicle && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Vehicle</Text>
            <InfoRow icon="bus-outline" label="Vehicle" value={`${(user as any).vehicle.make} ${(user as any).vehicle.model}`} />
            <InfoRow icon="reader-outline" label="Plate" value={(user as any).vehicle.plate} />
            <InfoRow icon="people-outline" label="Capacity" value={`${(user as any).vehicle.capacity} passengers`} />
            {(user as any).vehicle.accessibilityFeatures?.length > 0 && (
              <View style={styles.featureWrap}>
                {((user as any).vehicle.accessibilityFeatures as string[]).map((f) => (
                  <View key={f} style={styles.featureChip}>
                    <Text style={styles.featureText}>{f.replace(/_/g, ' ')}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={isLoading}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
        >
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon as any} size={18} color={Colors.primary} style={styles.infoIcon} />
      <View>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarInitial: { fontSize: 40, fontWeight: FONT_WEIGHT.bold, color: Colors.white },
  name: { fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: Colors.white },
  role: { fontSize: FONT_SIZE.sm, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: 4 },
  rating: { fontSize: FONT_SIZE.md, color: Colors.white, fontWeight: FONT_WEIGHT.bold },
  ratingCount: { fontSize: FONT_SIZE.xs, color: 'rgba(255,255,255,0.6)' },
  section: {
    backgroundColor: Colors.card,
    borderRadius: BORDER_RADIUS.lg,
    margin: SPACING.md,
    marginBottom: 0,
    padding: SPACING.md,
    ...SHADOW.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.sm,
    fontWeight: FONT_WEIGHT.bold,
    color: Colors.text.secondary,
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm },
  infoIcon: { marginRight: SPACING.sm, width: 24 },
  infoLabel: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary },
  infoValue: { fontSize: FONT_SIZE.sm, color: Colors.text.primary, fontWeight: FONT_WEIGHT.medium },
  featureWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.xs },
  featureChip: {
    backgroundColor: Colors.success + '15',
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.success,
  },
  featureText: { fontSize: FONT_SIZE.xs, color: Colors.success, fontWeight: FONT_WEIGHT.medium },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    margin: SPACING.lg,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5,
    borderColor: Colors.error,
  },
  logoutText: { fontSize: FONT_SIZE.md, color: Colors.error, fontWeight: FONT_WEIGHT.semibold },
});
