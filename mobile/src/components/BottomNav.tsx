import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, floatShadow, fonts, radius } from '../theme';

const TABS = [
  { key: 'home', label: 'Ride', icon: 'car-outline', activeIcon: 'car', path: '/' },
  { key: 'trips', label: 'Trips', icon: 'ticket-outline', activeIcon: 'ticket', path: '/trips' },
  { key: 'drive', label: 'Drive', icon: 'speedometer-outline', activeIcon: 'speedometer', path: '/drive' },
  { key: 'profile', label: 'You', icon: 'person-outline', activeIcon: 'person', path: '/profile' },
] as const;

export function BottomNav({ active }: { active: (typeof TABS)[number]['key'] }) {
  const router = useRouter();
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={[styles.bar, floatShadow]}>
        {TABS.map((tab) => {
          const isActive = tab.key === active;
          return (
            <Pressable
              key={tab.key}
              onPress={() => router.replace(tab.path as never)}
              style={[styles.item, isActive && styles.itemActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
            >
              <Ionicons
                name={(isActive ? tab.activeIcon : tab.icon) as never}
                size={19}
                color={isActive ? '#ffffff' : colors.ink}
              />
              <Text style={[styles.label, isActive && styles.labelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 14,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderWidth: 1,
    borderColor: 'rgba(14,15,18,0.06)',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  itemActive: { backgroundColor: colors.ink },
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.inkSoft },
  labelActive: { color: '#ffffff', fontFamily: fonts.semibold },
});
