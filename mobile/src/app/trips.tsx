import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Card, EmptyState, Pill, PrimaryButton, Screen, SectionTitle } from '../components/Bits';
import { BottomNav } from '../components/BottomNav';
import { useAuth } from '../lib/auth';
import { formatRideDay, formatRideTime, formatRwf, statusLabel, statusTone } from '../lib/format';
import { listMyBookings } from '../lib/services';
import { colors, fonts } from '../theme';
import type { Booking } from '../types';

export default function TripsScreen() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setBookings(await listMyBookings());
    } catch {
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setLoading(false);
      return;
    }
    void load();
  }, [ready, user, load]);

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Text style={styles.title}>My trips</Text>
        <Text style={styles.sub}>Every seat you booked, in one place.</Text>

        {!user ? (
          <Card style={{ marginTop: 18 }}>
            <Text style={styles.cardTitle}>Sign in to see your trips</Text>
            <Text style={styles.cardNote}>Your bookings follow your Ryder account.</Text>
            <View style={{ marginTop: 14 }}>
              <PrimaryButton label="Sign in" onPress={() => router.push('/login')} />
            </View>
          </Card>
        ) : loading ? (
          <Card style={{ alignItems: 'center', paddingVertical: 30, marginTop: 18 }}>
            <ActivityIndicator color={colors.ink} />
          </Card>
        ) : bookings.length === 0 ? (
          <View style={{ marginTop: 18 }}>
            <EmptyState title="No trips yet" note="Book a seat and it will show up here." />
          </View>
        ) : (
          <>
            <SectionTitle title="Bookings" />
            {bookings.map((booking) => {
              const journey = booking.journey;
              return (
                <Card key={booking.id} style={{ marginBottom: 12 }}>
                  <View style={styles.rowTop}>
                    <Text style={styles.route}>
                      {journey?.areaName || journey?.originName || 'Ride'} →{' '}
                      {journey?.destinationName || 'Destination'}
                    </Text>
                    <Pill label={statusLabel(booking.status)} tone={statusTone(booking.status)} />
                  </View>
                  <Text style={styles.meta}>
                    {journey ? `${formatRideDay(journey.departureAt)} · ${formatRideTime(journey.departureAt)}` : 'Flexible departure'}
                  </Text>
                  <View style={styles.bottomRow}>
                    <Text style={styles.seats}>
                      {booking.seatsRequested} {booking.seatsRequested === 1 ? 'seat' : 'seats'}
                    </Text>
                    <Text style={styles.price}>{formatRwf(booking.totalPriceRwf)}</Text>
                  </View>
                </Card>
              );
            })}
          </>
        )}
      </Screen>
      <BottomNav active="trips" />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.8, color: colors.ink, marginTop: 10 },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 4 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  cardNote: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.muted, marginTop: 4 },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  route: { flex: 1, fontFamily: fonts.semibold, fontSize: 14.5, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 6 },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  seats: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.inkSoft },
  price: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
});
