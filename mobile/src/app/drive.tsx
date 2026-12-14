import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card, EmptyState, Pill, PrimaryButton, Screen, SectionTitle } from '../components/Bits';
import { BottomNav } from '../components/BottomNav';
import { useAuth } from '../lib/auth';
import { formatRideDay, formatRideTime, formatRwf, statusLabel, statusTone } from '../lib/format';
import {
  getDriverWallet,
  listDriverBookings,
  listOpenRideRequests,
  requestDriverWithdrawal,
  respondToBooking,
} from '../lib/services';
import { colors, fonts, radius } from '../theme';
import type { Booking, DriverWallet, RideRequest } from '../types';

type PortalTab = 'earnings' | 'clients' | 'requests';

export default function DriveScreen() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [section, setSection] = useState<PortalTab>('earnings');
  const [requests, setRequests] = useState<Booking[]>([]);
  const [wallet, setWallet] = useState<DriverWallet | null>(null);
  const [clients, setClients] = useState<RideRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawPhone, setWithdrawPhone] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const isDriver = user?.role === 'DRIVER';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [bkgs, w, openReqs] = await Promise.all([
        listDriverBookings().catch(() => [] as Booking[]),
        getDriverWallet().catch(() => null),
        listOpenRideRequests().catch(() => [] as RideRequest[]),
      ]);
      setRequests(bkgs);
      setWallet(w);
      setClients(openReqs);
      if (user?.phone) {
        setWithdrawPhone((prev) => prev || user.phone || '');
      }
    } finally {
      setLoading(false);
    }
  }, [user?.phone]);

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
    } finally {
      setBusyId(null);
    }
  };

  const submitWithdrawal = async () => {
    setNotice(null);
    const amount = Math.round(Number(withdrawAmount));
    if (!Number.isFinite(amount) || amount < 100) {
      setNotice('Minimum payout is 100 RWF.');
      return;
    }
    if (!withdrawPhone.trim()) {
      setNotice('Enter your MTN MoMo or Airtel Money number.');
      return;
    }
    setWithdrawing(true);
    try {
      const wd = await requestDriverWithdrawal({
        grossAmountRwf: amount,
        payoutDestination: withdrawPhone.trim(),
      });
      setWithdrawAmount('');
      setNotice(`Payout requested: ${formatRwf(wd.netPayoutRwf)} net to ${wd.payoutDestination}.`);
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not request payout.');
    } finally {
      setWithdrawing(false);
    }
  };

  const pending = requests.filter((b) => b.status === 'PENDING' || b.status === 'REQUESTED');
  const grossPreview = Math.max(0, Math.round(Number(withdrawAmount) || 0));
  const netPreview = Math.max(0, grossPreview - Math.round(grossPreview * 0.1));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Text style={styles.title}>Driver portal</Text>
        <Text style={styles.sub}>Earnings, available clients, and seat requests.</Text>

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
                <Text style={styles.statLabel}>Available</Text>
                <Text style={styles.statValue}>{formatRwf(wallet?.availableBalanceRwf ?? 0)}</Text>
              </Card>
              <Card style={styles.stat}>
                <Text style={styles.statLabel}>In escrow</Text>
                <Text style={styles.statValue}>{formatRwf(wallet?.pendingBalanceRwf ?? 0)}</Text>
              </Card>
              <Card style={styles.stat}>
                <Text style={styles.statLabel}>Clients</Text>
                <Text style={styles.statValue}>{clients.length}</Text>
              </Card>
            </View>

            <View style={styles.tabs}>
              {(
                [
                  ['earnings', 'Earnings'],
                  ['clients', `Clients (${clients.length})`],
                  ['requests', `Bookings (${pending.length})`],
                ] as const
              ).map(([key, label]) => (
                <Pressable
                  key={key}
                  onPress={() => setSection(key)}
                  style={[styles.tabBtn, section === key && styles.tabBtnActive]}
                >
                  <Text style={[styles.tabText, section === key && styles.tabTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {notice ? (
              <Card style={{ marginTop: 12, backgroundColor: '#f0fdf4' }}>
                <Text style={{ fontFamily: fonts.medium, fontSize: 12.5, color: colors.ink }}>
                  {notice}
                </Text>
              </Card>
            ) : null}

            {loading ? (
              <Card style={{ alignItems: 'center', paddingVertical: 30, marginTop: 14 }}>
                <ActivityIndicator color={colors.ink} />
              </Card>
            ) : section === 'earnings' ? (
              <>
                <SectionTitle title="Request Mobile Money payout" />
                <Card>
                  <Text style={styles.cardNote}>
                    Total earned: {formatRwf(wallet?.totalEarnedRwf ?? 0)} · Withdrawn:{' '}
                    {formatRwf(wallet?.totalWithdrawnRwf ?? 0)}
                  </Text>
                  <TextInput
                    placeholder="Amount in RWF (e.g. 2000)"
                    keyboardType="numeric"
                    value={withdrawAmount}
                    onChangeText={setWithdrawAmount}
                    style={styles.input}
                    placeholderTextColor={colors.muted}
                  />
                  <TextInput
                    placeholder="MTN MoMo / Airtel number (078...)"
                    keyboardType="phone-pad"
                    value={withdrawPhone}
                    onChangeText={setWithdrawPhone}
                    style={styles.input}
                    placeholderTextColor={colors.muted}
                  />
                  {grossPreview > 0 ? (
                    <Text style={[styles.meta, { marginBottom: 10 }]}>
                      Net MoMo payout (after 5% fee + 5% Ryder commission):{' '}
                      {formatRwf(netPreview)}
                    </Text>
                  ) : null}
                  <PrimaryButton
                    label="Request payout"
                    onPress={submitWithdrawal}
                    loading={withdrawing}
                    disabled={(wallet?.availableBalanceRwf ?? 0) < 100}
                  />
                </Card>

                {wallet && wallet.withdrawals.length > 0 ? (
                  <>
                    <SectionTitle title="Recent payouts" />
                    {wallet.withdrawals.map((wd) => (
                      <Card key={wd.id} style={{ marginBottom: 10 }}>
                        <View style={styles.rowTop}>
                          <Text style={styles.route}>
                            {formatRwf(wd.netPayoutRwf)} → {wd.payoutDestination}
                          </Text>
                          <Pill label={wd.status} tone={statusTone(wd.status)} />
                        </View>
                        <Text style={styles.meta}>
                          Gross {formatRwf(wd.grossAmountRwf)} · {wd.createdAt.slice(0, 10)}
                        </Text>
                      </Card>
                    ))}
                  </>
                ) : null}
              </>
            ) : section === 'clients' ? (
              <>
                <SectionTitle title="Available clients (requested rides)" />
                {clients.length === 0 ? (
                  <EmptyState
                    title="No client requests yet"
                    note="Passengers requesting custom routes appear here."
                  />
                ) : (
                  clients.map((cr) => (
                    <Card key={cr.id} style={{ marginBottom: 12 }}>
                      <View style={styles.rowTop}>
                        <Text style={styles.route}>
                          {cr.originName} → {cr.destinationName}
                        </Text>
                        {cr.maxPricePerSeatRwf ? (
                          <Pill label={formatRwf(cr.maxPricePerSeatRwf)} tone="mint" />
                        ) : null}
                      </View>
                      <Text style={styles.meta}>
                        {cr.passenger.fullName} · {cr.seatsNeeded}{' '}
                        {cr.seatsNeeded === 1 ? 'seat' : 'seats'} · {cr.travelDate.slice(0, 10)}
                        {cr.preferredTimeWindow ? ` · ${cr.preferredTimeWindow}` : ''}
                      </Text>
                      {cr.notes ? <Text style={styles.meta}>"{cr.notes}"</Text> : null}
                    </Card>
                  ))
                )}
              </>
            ) : (
              <>
                <SectionTitle title="Seat requests" />
                {requests.length === 0 ? (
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
                        {booking.seatsRequested === 1 ? 'seat' : 'seats'} ·{' '}
                        {formatRwf(booking.totalPriceRwf)}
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
  stat: { flex: 1, paddingVertical: 14, paddingHorizontal: 10, borderRadius: radius.md },
  statLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  statValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginTop: 4 },
  tabs: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  tabBtnActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  tabText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.ink },
  tabTextActive: { color: '#fff' },
  input: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.ink,
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  route: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
});
