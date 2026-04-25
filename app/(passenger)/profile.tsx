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
import type { PassengerProfile } from '../../types';

export default function PassengerProfileScreen() {
  const user = useAuthStore((s) => s.user) as PassengerProfile | null;
  const logout = useAuthStore((s) => s.logout);
  const isLoading = useAuthStore((s) => s.isLoading);

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  };

  if (!user) return null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitial}>{user.name?.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
          {user.rating > 0 && (
            <View style={styles.ratingRow}>
              <Text style={styles.star}>⭐</Text>
              <Text style={styles.rating}>{user.rating.toFixed(1)}</Text>
              <Text style={styles.ratingCount}>({user.totalRides} rides)</Text>
            </View>
          )}
        </View>

        {/* Info section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact</Text>
          <InfoRow icon="call-outline" label="Phone" value={user.phone} />
          <InfoRow icon="mail-outline" label="Email" value={user.email} />
        </View>

        {user.accessibilityNeeds?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Accessibility needs</Text>
            <View style={styles.needsWrap}>
              {user.accessibilityNeeds.map((need) => (
                <View key={need} style={styles.needChip}>
                  <Text style={styles.needText}>{need}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {user.emergencyContact && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Emergency Contact</Text>
            <InfoRow icon="person-outline" label="Name" value={user.emergencyContact.name} />
            <InfoRow icon="call-outline" label="Phone" value={user.emergencyContact.phone} />
            <InfoRow
              icon="heart-outline"
              label="Relationship"
              value={user.emergencyContact.relationship}
            />
          </View>
        )}

        {/* Sign out */}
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
  avatarSection: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    paddingBottom: SPACING.xxl,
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
  email: { fontSize: FONT_SIZE.sm, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: 4 },
  star: { fontSize: 16 },
  rating: { fontSize: FONT_SIZE.md, color: Colors.white, fontWeight: FONT_WEIGHT.bold },
  ratingCount: { fontSize: FONT_SIZE.xs, color: 'rgba(255,255,255,0.6)' },
  section: {
    backgroundColor: Colors.card,
    borderRadius: BORDER_RADIUS.lg,
    margin: SPACING.md,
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
  needsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  needChip: {
    backgroundColor: Colors.accent + '20',
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  needText: { fontSize: FONT_SIZE.xs, color: Colors.accentDark, fontWeight: FONT_WEIGHT.medium },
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
