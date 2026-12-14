import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, cardShadow, fonts, radius } from '../theme';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
          <View style={{ height: 116 }} />
        </ScrollView>
      ) : (
        <View style={styles.scroll}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, cardShadow, style]}>{children}</View>;
}

export function Pill({
  label,
  tone = 'muted',
}: {
  label: string;
  tone?: 'mint' | 'amber' | 'rose' | 'sky' | 'muted';
}) {
  const map = {
    mint: { bg: colors.mintSoft, fg: '#067a55' },
    amber: { bg: colors.amberSoft, fg: '#9a5b05' },
    rose: { bg: colors.roseSoft, fg: '#b0173c' },
    sky: { bg: colors.skySoft, fg: '#1e4fd8' },
    muted: { bg: '#f1f3f7', fg: colors.muted },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: map.bg }]}>
      <Text style={[styles.pillText, { color: map.fg }]}>{label}</Text>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  tone = 'dark',
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  tone?: 'dark' | 'light';
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        tone === 'light' ? styles.buttonLight : styles.buttonDark,
        isDisabled && { opacity: 0.55 },
        pressed && !isDisabled && { transform: [{ scale: 0.99 }] },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tone === 'light' ? colors.ink : '#ffffff'} />
      ) : (
        <Text style={[styles.buttonText, tone === 'light' && { color: colors.ink }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action}
    </View>
  );
}

export function EmptyState({ title, note }: { title: string; note?: string }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {note ? <Text style={styles.emptyNote}>{note}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  scroll: { paddingHorizontal: 20, paddingTop: 8 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
  },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  pillText: { fontFamily: fonts.semibold, fontSize: 11 },
  button: {
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  buttonDark: { backgroundColor: colors.ink },
  buttonLight: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: colors.line },
  buttonText: { color: '#ffffff', fontFamily: fonts.semibold, fontSize: 15 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink, letterSpacing: -0.3 },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  emptyNote: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 4, textAlign: 'center' },
});
