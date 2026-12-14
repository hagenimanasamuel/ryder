import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, PrimaryButton, Screen } from '../../components/Bits';
import { useAuth } from '../../lib/auth';
import { getVehiclePhoto } from '../../lib/carImage';
import { formatRideDay, formatRideTime, formatRwf, initials } from '../../lib/format';
import { getJourney, requestSeats } from '../../lib/services';
import { colors, fonts, radius, floatShadow } from '../../theme';
import type { Journey } from '../../types';

export default function RideDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [loading, setLoading] = useState(true);
  const [seats, setSeats] = useState(1);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'ok' | 'bad' } | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      setJourney(await getJourney(String(id)));
    } catch {
      setJourney(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const book = async () => {
    if (!journey) return;
    if (!user) {
      router.push('/login');
      return;
    }
    setSending(true);
    setMessage(null);
    try {
      await requestSeats({ journeyId: journey.id, seatsRequested: seats, paymentMethod: 'CASH' });
      setMessage({ text: 'Seat request sent. The driver will answer soon.', tone: 'ok' });
      await load();
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : 'Request failed.', tone: 'bad' });
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator color={colors.ink} />
        </View>
      </Screen>
    );
  }

  if (!journey) {
    return (
      <Screen>
        <Pressable onPress={() => router.back()} style={styles.backPlain}>
          <Ionicons name="arrow-back" size={18} color={colors.ink} />
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Card style={{ marginTop: 20 }}>
          <Text style={styles.emptyTitle}>Ride not found</Text>
          <Text style={styles.emptyNote}>It may have been cancelled by the driver.</Text>
        </Card>
      </Screen>
    );
  }

  const maxSeats = Math.max(1, journey.availableSeats);
  const driver = journey.driverProfile.user;

  return (
    <Screen>
      <View style={styles.heroWrap}>
        <Image source={getVehiclePhoto(journey.vehicle)} style={styles.hero} />
        <Pressable onPress={() => router.back()} style={[styles.floatBack, floatShadow]}>
          <Ionicons name="arrow-back" size={18} color={colors.ink} />
        </Pressable>
        <View style={styles.heroChip}>
          <Text style={styles.heroChipText}>{journey.vehicle.plateNumber}</Text>
        </View>
      </View>

      <Text style={styles.route}>
        {journey.areaName || journey.originName} → {journey.destinationName}
      </Text>
      <Text style={styles.sub}>
        {journey.departureAt
          ? `${formatRideDay(journey.departureAt)} · ${formatRideTime(journey.departureAt)} · `
          : ''}
        {journey.vehicle.make} {journey.vehicle.model}
      </Text>

      <Card style={{ marginTop: 14 }}>
        <View style={styles.driverRow}>
          <View style={styles.driverAvatar}>
            <Text style={styles.driverInitials}>{initials(driver.fullName)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.driverName}>{driver.fullName}</Text>
            <Text style={styles.driverMeta}>
              {journey.vehicle.year} · {journey.vehicle.color} · {journey.vehicle.seatCapacity} seats
            </Text>
          </View>
          <View style={styles.verified}>
            <Ionicons name="shield-checkmark" size={12} color="#067a55" />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Pickup</Text>
          <Text style={styles.detailValue}>
            {journey.pickupDescription || `${journey.pickupRadiusKm} km radius`}
          </Text>
        </View>
        {journey.description ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Note</Text>
            <Text style={styles.detailValue}>{journey.description}</Text>
          </View>
        ) : null}
      </Card>

      <Card style={{ marginTop: 12 }}>
        <View style={styles.priceRow}>
          <View>
            <Text style={styles.priceLabel}>Price per seat</Text>
            <Text style={styles.price}>{formatRwf(journey.pricePerSeatRwf)}</Text>
          </View>
          <View style={styles.stepper}>
            <Pressable
              onPress={() => setSeats((s) => Math.max(1, s - 1))}
              style={styles.stepBtn}
              accessibilityLabel="Remove one seat"
            >
              <Ionicons name="remove" size={15} color={colors.ink} />
            </Pressable>
            <Text style={styles.stepValue}>{seats}</Text>
            <Pressable
              onPress={() => setSeats((s) => Math.min(maxSeats, s + 1))}
              style={styles.stepBtn}
              accessibilityLabel="Add one seat"
            >
              <Ionicons name="add" size={15} color={colors.ink} />
            </Pressable>
          </View>
        </View>
        <Text style={styles.total}>
          Total {formatRwf(journey.pricePerSeatRwf * seats)} · {journey.availableSeats} seats left
        </Text>

        {message ? (
          <View style={[styles.banner, message.tone === 'ok' ? styles.bannerOk : styles.bannerBad]}>
            <Text
              style={[styles.bannerText, { color: message.tone === 'ok' ? '#067a55' : '#b0173c' }]}
            >
              {message.text}
            </Text>
          </View>
        ) : null}

        <View style={{ marginTop: 14 }}>
          <PrimaryButton
            label={user ? 'Request seats' : 'Sign in to book'}
            onPress={book}
            loading={sending}
            disabled={journey.availableSeats <= 0}
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: 60, alignItems: 'center' },
  heroWrap: { marginTop: 8, borderRadius: radius.lg, overflow: 'hidden' },
  hero: { width: '100%', height: 200, backgroundColor: '#e6eefb' },
  floatBack: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroChip: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(14,15,18,0.72)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  heroChipText: { color: '#ffffff', fontFamily: fonts.semibold, fontSize: 11 },
  route: {
    fontFamily: fonts.bold,
    fontSize: 21,
    letterSpacing: -0.6,
    color: colors.ink,
    marginTop: 16,
  },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 4 },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  driverAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#ffe6b8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverInitials: { fontFamily: fonts.bold, fontSize: 14, color: '#8a5200' },
  driverName: { fontFamily: fonts.semibold, fontSize: 14.5, color: colors.ink },
  driverMeta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 2 },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.mintSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  verifiedText: { fontFamily: fonts.semibold, fontSize: 10.5, color: '#067a55' },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 14 },
  detailRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  detailLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, width: 58 },
  detailValue: { flex: 1, fontFamily: fonts.medium, fontSize: 12.5, color: colors.ink },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  priceLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  price: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink, marginTop: 2 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  stepBtn: { padding: 4 },
  stepValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, minWidth: 14, textAlign: 'center' },
  total: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 12 },
  banner: { borderRadius: radius.sm, padding: 10, marginTop: 12 },
  bannerOk: { backgroundColor: colors.mintSoft },
  bannerBad: { backgroundColor: colors.roseSoft },
  bannerText: { fontFamily: fonts.medium, fontSize: 12.5 },
  backPlain: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  backText: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  emptyNote: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 4 },
});
