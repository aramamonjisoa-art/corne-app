import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

/** Add-a-book screens: search, scan, typed by hand. */
export default function AddLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: colors.paper } }}
    />
  );
}
