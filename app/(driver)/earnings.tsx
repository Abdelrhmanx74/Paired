import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { driverApi } from '../../services/api';
import { Colors } from '../../constants/Colors';
import { SPACING, FONT_SIZE, BORDER_RADIUS, SHADOW, FONT_WEIGHT } from '../../constants/Theme';

type Period = 'today' | 'week' | 'month';

interface EarningsData {
  total: number;
  rides: number;
}

export default function EarningsScreen() {
  const [period, setPeriod] = useState<Period>('today');
  const [data, setData] = useState<EarningsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchEarnings();
  }, [period]);

  const fetchEarnings = async () => {
    setIsLoading(true);
    try {
      const { data: res } = await driverApi.getEarnings(period);
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setIsLoading(false);
    }
  };

  const periodLabels: Record<Period, string> = {
    today: 'Today',
    week: 'This Week',
    month: 'This Month',
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Earnings</Text>

      {/* Period selector */}
      <View style={styles.segmented}>
        {(['today', 'week', 'month'] as Period[]).map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.segment, period === p && styles.segmentActive]}
            onPress={() => setPeriod(p)}
            accessibilityRole="radio"
            accessibilityState={{ checked: period === p }}
          >
            <Text style={[styles.segmentText, period === p && styles.segmentTextActive]}>
              {periodLabels[p]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : data ? (
          <View style={styles.statsGrid}>
            <StatCard
              icon="cash-outline"
              label="Total Earnings"
              value={`EGP ${data.total.toFixed(2)}`}
              color={Colors.success}
            />
            <StatCard
              icon="car-outline"
              label="Rides Completed"
              value={String(data.rides)}
              color={Colors.primary}
            />
            {data.rides > 0 && (
              <StatCard
                icon="calculator-outline"
                label="Avg per Ride"
                value={`EGP ${(data.total / data.rides).toFixed(2)}`}
                color={Colors.accent}
              />
            )}
          </View>
        ) : (
          <View style={styles.center}>
            <Text style={styles.emptyText}>No data available</Text>
          </View>
        )}

        {/* Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>💡 Tips to earn more</Text>
          {[
            'Drive during peak hours (7–9 AM, 4–7 PM)',
            'Maintain a high acceptance rate',
            'Get more 5-star ratings by being on time',
            'Complete your vehicle accessibility setup',
          ].map((tip) => (
            <View key={tip} style={styles.tipRow}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: string;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={[styles.statCard, { borderTopColor: color, borderTopWidth: 3 }]}>
      <Ionicons name={icon as any} size={28} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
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
  segmented: {
    flexDirection: 'row',
    backgroundColor: Colors.border,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    padding: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.sm,
  },
  segmentActive: { backgroundColor: Colors.card, ...SHADOW.sm },
  segmentText: { fontSize: FONT_SIZE.sm, color: Colors.text.secondary, fontWeight: FONT_WEIGHT.medium },
  segmentTextActive: { color: Colors.primary, fontWeight: FONT_WEIGHT.bold },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  emptyText: { color: Colors.text.secondary, fontSize: FONT_SIZE.sm },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: SPACING.md,
    gap: SPACING.md,
  },
  statCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Colors.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'flex-start',
    ...SHADOW.sm,
  },
  statValue: {
    fontSize: FONT_SIZE.xl,
    fontWeight: FONT_WEIGHT.bold,
    color: Colors.text.primary,
    marginTop: SPACING.sm,
  },
  statLabel: { fontSize: FONT_SIZE.xs, color: Colors.text.secondary, marginTop: 2 },
  tipsCard: {
    backgroundColor: Colors.card,
    borderRadius: BORDER_RADIUS.lg,
    margin: SPACING.md,
    padding: SPACING.md,
    ...SHADOW.sm,
  },
  tipsTitle: { fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.bold, color: Colors.text.primary, marginBottom: SPACING.sm },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  tipText: { flex: 1, fontSize: FONT_SIZE.sm, color: Colors.text.secondary },
});
