import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Card, EmptyState, Pill, PrimaryButton, Screen, SectionTitle } from '../components/Bits';
import { BottomNav } from '../components/BottomNav';
import { useAuth } from '../lib/auth';
import { formatRideDay, formatRideTime, statusLabel, statusTone } from '../lib/format';
import { listDriverBookings, respondToBooking } from '../lib/services';
import { colors, fonts, radius } from '../theme';
import type { Booking } from '../types';

export default function DriveScreen() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [requests, setRequests] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isDriver = user?.role === 'DRIVER';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRequests(await listDriverBookings());
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user || !isDriver) {
      setLoading(false);
      return;
    }
    void load();
  }, [ready, user, isDriver, load]);

  const answer = async (booking: Booking, action: 'ACCEPT' | 'REJECT') => {
    setBusyId(booking.id);
    try {
      await respondToBooking(booking.id, action);
      await load();
    } catch {
      /* keep the list as is */
    } finally {
      setBusyId(null);
    }
  };

  const pending = requests.filter((b) => b.status === 'PENDING' || b.status === 'REQUESTED');

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Text style={styles.title}>Driver portal</Text>
        <Text style={styles.sub}>Requests, trips and your car in one place.</Text>

        {!user ? (
          <Card style={{ marginTop: 18 }}>
            <Text style={styles.cardTitle}>Sign in as a driver</Text>
            <Text style={styles.cardNote}>Use your Ryder driver account to open the portal.</Text>
            <View style={{ marginTop: 14 }}>
              <PrimaryButton label="Sign in" onPress={() => router.push('/login')} />
            </View>
          </Card>
        ) : !isDriver ? (
          <Card style={{ marginTop: 18 }}>
            <Text style={styles.cardTitle}>You ride as a passenger</Text>
            <Text style={styles.cardNote}>
              Driver tools open after the Ryder team verifies your car and licence.
            </Text>
          </Card>
        ) : (
          <>
            <View style={styles.stats}>
              <Card style={styles.stat}>
                <Text style={styles.statLabel}>Pending</Text>
                <Text style={styles.statValue}>{pending.length}</Text>
              </Card>
              <Card style={styles.stat}>
                <Text style={styles.statLabel}>Bookings</Text>
                <Text style={styles.statValue}>{requests.length}</Text>
              </Card>
              <Card style={styles.stat}>
                <Text style={styles.statLabel}>Accepted</Text>
                <Text style={styles.statValue}>
                  {requests.filter((b) => b.status === 'CONFIRMED' || b.status === 'ACCEPTED').length}
                </Text>
              </Card>
            </View>

            <SectionTitle title="Seat requests" />
            {loading ? (
              <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
                <ActivityIndicator color={colors.ink} />
              </Card>
            ) : requests.length === 0 ? (
              <EmptyState title="No requests yet" note="New seat requests appear here." />
            ) : (
              requests.map((booking) => (
                <Card key={booking.id} style={{ marginBottom: 12 }}>
                  <View style={styles.rowTop}>
                    <Text style={styles.route}>
                      {booking.journey?.originName || 'Ride'} →{' '}
                      {booking.journey?.destinationName || 'Destination'}
                    </Text>
                    <Pill label={statusLabel(booking.status)} tone={statusTone(booking.status)} />
                  </View>
                  <Text style={styles.meta}>
                    {booking.passenger?.fullName || 'Passenger'} · {booking.seatsRequested}{' '}
                    {booking.seatsRequested === 1 ? 'seat' : 'seats'}
                    {booking.journey
                      ? ` · ${formatRideDay(booking.journey.departureAt)} ${formatRideTime(booking.journey.departureAt)}`
                      : ''}
                  </Text>

                  {booking.status === 'PENDING' || booking.status === 'REQUESTED' ? (
                    <View style={styles.actions}>
                      <View style={{ flex: 1 }}>
                        <PrimaryButton
                          label="Accept"
                          onPress={() => answer(booking, 'ACCEPT')}
                          loading={busyId === booking.id}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <PrimaryButton
                          label="Decline"
                          tone="light"
                          onPress={() => answer(booking, 'REJECT')}
                          disabled={busyId === booking.id}
                        />
                      </View>
                    </View>
                  ) : null}
                </Card>
              ))
            )}
          </>
        )}
      </Screen>
      <BottomNav active="drive" />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.8, color: colors.ink, marginTop: 10 },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 4 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  cardNote: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.muted, marginTop: 4 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 18 },
  stat: { flex: 1, paddingVertical: 14, paddingHorizontal: 12, borderRadius: radius.md },
  statLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  statValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink, marginTop: 4 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  route: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
});
