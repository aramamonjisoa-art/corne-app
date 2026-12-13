import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { colors, fonts, radii, space } from '@/theme/tokens';

/** Icon path and label for each route of the (tabs) group, as in the mockups. */
const TABS: Record<string, { d: string; label: string }> = {
  index: { label: 'accueil', d: 'M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z' },
  biblio: {
    label: 'biblio',
    d: 'M4 4 H8 V20 H4 Z M10 4 H14 V20 H10 Z M15.5 5 L19 4.2 L22 19 L18.5 19.8 Z',
  },
  stats: { label: 'stats', d: 'M5 20 V12 M10 20 V6 M15 20 V10 M20 20 V14' },
  reglages: { label: 'réglages', d: 'M4 7 H20 M4 17 H20 M9 4 V10 M15 14 V20' },
};

/**
 * Floating black pill tab bar with a pink "add" button in the middle.
 * The add button opens the add-a-book screens above the tabs.
 */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  const tabs = state.routes.map((route, index) => {
    const tab = TABS[route.name];
    if (!tab) return null;
    const focused = state.index === index;
    const color = focused ? colors.pink : colors.onInk;

    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };

    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={tab.label}
        style={styles.tab}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path d={tab.d} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <Text style={[styles.label, { color }]}>{tab.label}</Text>
      </Pressable>
    );
  });

  const middle = Math.ceil(tabs.length / 2);

  return (
    <View style={[styles.wrapper, { bottom: Math.max(insets.bottom, space.lg) }]} pointerEvents="box-none">
      <View style={styles.bar}>
        {tabs.slice(0, middle)}
        <Pressable
          onPress={() => router.push('/ajout')}
          accessibilityRole="button"
          accessibilityLabel="Ajouter un livre"
          style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.7 }]}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path d="M12 5 V19 M5 12 H19" stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" />
          </Svg>
        </Pressable>
        {tabs.slice(middle)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 12, right: 12 },
  bar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.ink,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
  },
  tab: { alignItems: 'center', justifyContent: 'center', gap: 3, minWidth: 56, minHeight: 48 },
  label: { fontFamily: fonts.monoBold, fontSize: 10 },
  addButton: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.pink,
    borderWidth: 2,
    borderColor: colors.onInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
