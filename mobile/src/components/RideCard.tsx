import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Journey } from '../types';
import { formatRideDay, formatRideTime, formatRwf, firstName } from '../lib/format';
import { getVehiclePhoto } from '../lib/carImage';
import { colors, cardShadow, fonts, radius } from '../theme';

export function RideCard({ journey, onPress }: { journey: Journey; onPress: () => void }) {
  const seats = journey.availableSeats;
  return (
    <Pressable onPress={onPress} style={[styles.card, cardShadow]}>
      <View style={styles.top}>
        <View>
          <Text style={styles.time}>{formatRideTime(journey.departureAt)}</Text>
          <Text style={styles.day}>{formatRideDay(journey.departureAt)}</Text>
        </View>
        <View style={styles.priceBox}>
          <Text style={styles.price}>{formatRwf(journey.pricePerSeatRwf)}</Text>
          <Text style={styles.perSeat}>per seat</Text>
        </View>
      </View>

      <View style={styles.route}>
        <Image source={getVehiclePhoto(journey.vehicle)} style={styles.photo} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={styles.place}>
            {journey.areaName || journey.originName}
          </Text>
          <View style={styles.arrowRow}>
            <View style={styles.line} />
            <Ionicons name="arrow-forward" size={11} color={colors.faint} />
          </View>
          <Text numberOfLines={1} style={styles.place}>
            {journey.destinationName}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.meta}>
          {firstName(journey.driverProfile.user.fullName)} · {journey.vehicle.make}{' '}
          {journey.vehicle.model}
        </Text>
        <View style={[styles.seatBadge, seats <= 1 && styles.seatBadgeLow]}>
          <Text style={[styles.seatText, seats <= 1 && { color: '#b0173c' }]}>
            {seats <= 0 ? 'Full' : `${seats} ${seats === 1 ? 'seat' : 'seats'}`}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    marginBottom: 12,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  time: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink, letterSpacing: -0.5 },
  day: { fontFamily: fonts.regular, fontSize: 11.5, color: colors.muted, marginTop: 2 },
  priceBox: { alignItems: 'flex-end' },
  price: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  perSeat: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  route: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 },
  photo: { width: 64, height: 46, borderRadius: 10, backgroundColor: '#eef3fb' },
  place: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  arrowRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginVertical: 3 },
  line: { width: 16, height: 1, backgroundColor: colors.line },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  meta: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  seatBadge: {
    backgroundColor: colors.mintSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  seatBadgeLow: { backgroundColor: colors.roseSoft },
  seatText: { fontFamily: fonts.semibold, fontSize: 11, color: '#067a55' },
});
