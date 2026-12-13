import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Pill } from '@/components/ui';

const TABS = [
  { key: 'search', label: 'rechercher', href: '/ajout' },
  { key: 'scan', label: 'scanner', href: '/ajout/scan' },
  { key: 'manual', label: 'à la main', href: '/ajout/manuel' },
] as const;

/** The three ways to add a book, as switchable pills. */
export function AddTabs({ active }: { active: (typeof TABS)[number]['key'] }) {
  return (
    <View style={styles.row}>
      {TABS.map((t) => (
        <Pill
          key={t.key}
          selected={t.key === active}
          style={styles.pill}
          onPress={() => t.key !== active && router.replace(t.href)}
        >
          {t.label}
        </Pill>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  pill: { flex: 1, minHeight: 40 },
});

/** Leaves the add-a-book screens. They replace each other, so one step back is enough. */
export function closeAdd() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
