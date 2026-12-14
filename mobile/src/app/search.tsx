import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Card, EmptyState, Screen } from '../components/Bits';
import { RideCard } from '../components/RideCard';
import { listJourneys } from '../lib/services';
import { colors, fonts, radius } from '../theme';
import type { Journey } from '../types';

export default function SearchScreen() {
  const router = useRouter();
  const [destination, setDestination] = useState('');
  const [rides, setRides] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    try {
      const journeys = await listJourneys({ destination: query || undefined, limit: 20 });
      setRides(journeys);
    } catch {
      setRides([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => void load(destination.trim()), 350);
    return () => clearTimeout(id);
  }, [destination, load]);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={18} color={colors.ink} />
        </Pressable>
        <Text style={styles.title}>Find a ride</Text>
      </View>

      <Card style={{ marginTop: 14, paddingVertical: 12 }}>
        <View style={styles.row}>
          <View style={styles.dot} />
          <Text style={styles.rowLabel}>From</Text>
          <Text style={styles.rowValue}>Any pickup point</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <View style={[styles.dot, { backgroundColor: colors.sky }]} />
          <Text style={styles.rowLabel}>To</Text>
          <TextInput
            value={destination}
            onChangeText={setDestination}
            placeholder="Search a city or place"
            placeholderTextColor={colors.faint}
            style={styles.input}
            returnKeyType="search"
          />
        </View>
      </Card>

      <Text style={styles.count}>
        {loading ? 'Searching…' : `${rides.length} ${rides.length === 1 ? 'ride' : 'rides'} found`}
      </Text>

      {loading ? (
        <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
          <ActivityIndicator color={colors.ink} />
        </Card>
      ) : rides.length === 0 ? (
        <EmptyState title="No rides match" note="Try another destination or clear the search." />
      ) : (
        rides.map((journey) => (
          <RideCard
            key={journey.id}
            journey={journey}
            onPress={() => router.push(`/ride/${journey.id}`)}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  back: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  title: { fontFamily: fonts.bold, fontSize: 22, letterSpacing: -0.6, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.ink },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.muted, width: 34 },
  rowValue: { fontFamily: fonts.medium, fontSize: 13.5, color: colors.ink },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 13.5, color: colors.ink, padding: 0 },
  divider: { height: 1, backgroundColor: colors.line, marginHorizontal: 4 },
  count: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.muted,
    marginTop: 18,
    marginBottom: 10,
    marginLeft: 4,
  },
});
