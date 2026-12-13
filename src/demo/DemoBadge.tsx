import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/theme/tokens';

/** Small sticker that reminds visitors this is a demo with made-up books. */
export function DemoBadge() {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom: insets.bottom + 82 }]}>
      <Text style={styles.text}>démo · données fictives</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    backgroundColor: colors.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    transform: [{ rotate: '-3deg' }],
    opacity: 0.92,
  },
  text: {
    color: colors.onInk,
    fontFamily: fonts.monoBold,
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
