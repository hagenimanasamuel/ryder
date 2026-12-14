import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, EmptyState, Screen, SectionTitle } from '../components/Bits';
import { BottomNav } from '../components/BottomNav';
import { RideCard } from '../components/RideCard';
import { useAuth } from '../lib/auth';
import { greeting, initials } from '../lib/format';
import { listJourneys } from '../lib/services';
import { colors, cardShadow, fonts, radius } from '../theme';
import type { Journey } from '../types';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [rides, setRides] = useState<Journey[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const journeys = await listJourneys({ limit: 6 });
      setRides(journeys);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={styles.header}>
          <Text style={styles.brand}>RYDER</Text>
          <Pressable onPress={() => router.push('/profile')} style={styles.avatar}>
            <Text style={styles.avatarText}>{user ? initials(user.fullName) : 'R'}</Text>
          </Pressable>
        </View>

        <Text style={styles.greeting}>{user ? `${greeting()},` : 'Karibu to Ryder'}</Text>
        <Text style={styles.name}>{user ? user.fullName.split(' ')[0] : 'Travel well'}</Text>

        <LinearGradient
          colors={[colors.night, colors.nightMid, colors.nightEdge]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, cardShadow]}
        >
          <Text style={styles.heroKicker}>INTERCITY SEATS</Text>
          <Text style={styles.heroTitle}>Musanze to Kigali,{'\n'}without the wait.</Text>
          <Text style={styles.heroNote}>Verified drivers. Clear fares. Mobile Money or cash.</Text>

          <View style={styles.heroForm}>
            <View style={styles.heroField}>
              <View style={styles.dot} />
              <Text style={styles.heroFieldText}>From: any pickup point</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroField}>
              <View style={[styles.dot, { backgroundColor: colors.sky }]} />
              <Text style={styles.heroFieldText}>To: choose a city</Text>
            </View>
            <Pressable style={styles.heroButton} onPress={() => router.push('/search')}>
              <Ionicons name="search" size={15} color="#ffffff" />
              <Text style={styles.heroButtonText}>Find a ride</Text>
            </Pressable>
          </View>
        </LinearGradient>

        <SectionTitle
          title="Rides leaving soon"
          action={
            <Pressable onPress={load}>
              <Text style={styles.link}>Refresh</Text>
            </Pressable>
          }
        />

        {loading ? (
          <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
            <ActivityIndicator color={colors.ink} />
          </Card>
        ) : failed ? (
          <EmptyState title="Cannot load rides" note="Check your connection and try again." />
        ) : rides.length === 0 ? (
          <EmptyState title="No rides yet" note="New departures show up here first." />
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
      <BottomNav active="home" />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  brand: { fontFamily: fonts.bold, fontSize: 20, letterSpacing: 1.5, color: colors.ink },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#ffe6b8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 13, color: '#8a5200' },
  greeting: { fontFamily: fonts.hand, fontSize: 24, color: colors.muted, marginTop: 18 },
  name: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.8, color: colors.ink },
  hero: {
    borderRadius: radius.xl,
    padding: 18,
    marginTop: 16,
    overflow: 'hidden',
  },
  heroKicker: {
    fontFamily: fonts.semibold,
    fontSize: 9,
    letterSpacing: 1.6,
    color: 'rgba(255,255,255,0.5)',
  },
  heroTitle: {
    fontFamily: fonts.hand,
    fontSize: 28,
    lineHeight: 33,
    color: '#ffffff',
    marginTop: 8,
  },
  heroNote: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 8,
  },
  heroForm: {
    backgroundColor: '#ffffff',
    borderRadius: radius.md,
    padding: 10,
    marginTop: 14,
  },
  heroField: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 6 },
  heroFieldText: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.ink },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.ink },
  heroDivider: { height: 1, backgroundColor: colors.line, marginHorizontal: 6 },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.ink,
    borderRadius: 12,
    paddingVertical: 11,
    marginTop: 8,
  },
  heroButtonText: { color: '#ffffff', fontFamily: fonts.semibold, fontSize: 13 },
  link: { fontFamily: fonts.semibold, fontSize: 12, color: colors.sky },
});
