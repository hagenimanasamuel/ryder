import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Card, Pill, PrimaryButton, Screen } from '../components/Bits';
import { BottomNav } from '../components/BottomNav';
import { useAuth } from '../lib/auth';
import { initials } from '../lib/format';
import { colors, fonts, radius } from '../theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, busy } = useAuth();

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Text style={styles.title}>Your account</Text>

        {user ? (
          <>
            <Card style={{ marginTop: 18, alignItems: 'center', paddingVertical: 24 }}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials(user.fullName)}</Text>
              </View>
              <Text style={styles.name}>{user.fullName}</Text>
              <Text style={styles.email}>{user.email}</Text>
              <View style={{ marginTop: 10 }}>
                <Pill label={user.role.charAt(0) + user.role.slice(1).toLowerCase()} tone={user.role === 'DRIVER' ? 'mint' : 'sky'} />
              </View>
            </Card>

            <Card style={{ marginTop: 12 }}>
              <Row icon="call-outline" label="Phone" value={user.phone ?? 'Not added'} />
              <View style={styles.divider} />
              <Row
                icon="shield-checkmark-outline"
                label="Driver status"
                value={capitalise(user.driverProfile?.verificationStatus) ?? 'Passenger account'}
              />
              <View style={styles.divider} />
              <Row icon="chatbubble-ellipses-outline" label="Language" value={user.preferredLocale.toUpperCase()} />
            </Card>

            <View style={{ marginTop: 18 }}>
              <PrimaryButton label="Sign out" tone="light" onPress={logout} loading={busy} />
            </View>
          </>
        ) : (
          <Card style={{ marginTop: 18 }}>
            <Text style={styles.cardTitle}>You are not signed in</Text>
            <Text style={styles.cardNote}>Sign in to book seats and see your trips.</Text>
            <View style={{ marginTop: 14 }}>
              <PrimaryButton label="Sign in" onPress={() => router.push('/login')} />
            </View>
          </Card>
        )}
      </Screen>
      <BottomNav active="profile" />
    </View>
  );
}

function capitalise(value?: string | null): string | null {
  if (!value) return null;
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function Row({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={16} color={colors.muted} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.8, color: colors.ink, marginTop: 10 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ffe6b8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 20, color: '#8a5200' },
  name: { fontFamily: fonts.bold, fontSize: 19, color: colors.ink, marginTop: 12 },
  email: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  rowLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  rowValue: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  divider: { height: 1, backgroundColor: colors.line },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  cardNote: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.muted, marginTop: 4 },
  cardActive: { borderRadius: radius.md },
});
