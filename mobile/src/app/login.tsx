import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card, PrimaryButton, Screen } from '../components/Bits';
import { useAuth } from '../lib/auth';
import { colors, fonts, radius } from '../theme';

export default function LoginScreen() {
  const router = useRouter();
  const { login, error, busy, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = async () => {
    const ok = await login(email, password);
    if (ok) router.replace('/');
  };

  return (
    <Screen>
      <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Close">
        <Ionicons name="close" size={19} color={colors.ink} />
      </Pressable>

      <Text style={styles.kicker}>KARIBU</Text>
      <Text style={styles.title}>Sign in to Ryder</Text>
      <Text style={styles.note}>Book seats, track trips and talk to your driver.</Text>

      <Card style={{ marginTop: 20 }}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={colors.faint}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          style={styles.input}
        />
        <Text style={[styles.label, { marginTop: 14 }]}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Your password"
          placeholderTextColor={colors.faint}
          secureTextEntry
          style={styles.input}
        />

        {error ? (
          <View style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={{ marginTop: 18 }}>
          <PrimaryButton
            label={user ? 'Already signed in' : 'Sign in'}
            onPress={submit}
            loading={busy}
            disabled={!email.trim() || !password}
          />
        </View>
      </Card>

      <Text style={styles.hint}>
        Demo driver: bosco.driver@ryder.rw / RyderDemo123!
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  kicker: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    letterSpacing: 1.8,
    color: colors.muted,
    marginTop: 22,
  },
  title: { fontFamily: fonts.bold, fontSize: 28, letterSpacing: -0.8, color: colors.ink, marginTop: 6 },
  note: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 6 },
  label: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.muted, marginBottom: 6 },
  input: {
    height: 46,
    borderRadius: radius.sm,
    backgroundColor: '#f4f7fc',
    paddingHorizontal: 12,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.ink,
  },
  error: { backgroundColor: colors.roseSoft, borderRadius: radius.sm, padding: 10, marginTop: 14 },
  errorText: { fontFamily: fonts.medium, fontSize: 12.5, color: '#b0173c' },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 11.5,
    color: colors.faint,
    textAlign: 'center',
    marginTop: 18,
  },
});
