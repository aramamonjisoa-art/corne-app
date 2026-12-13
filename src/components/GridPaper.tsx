import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { colors, gridSize } from '@/theme/tokens';

/** Cream notebook paper with a fine square grid, drawn behind a screen. */
export function GridPaper() {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  const columns = Math.ceil(size.width / gridSize);
  const rows = Math.ceil(size.height / gridSize);

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
      {Array.from({ length: columns }, (_, i) => (
        <View key={`c${i}`} style={[styles.vertical, { left: i * gridSize }]} />
      ))}
      {Array.from({ length: rows }, (_, i) => (
        <View key={`r${i}`} style={[styles.horizontal, { top: i * gridSize }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  vertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.grid,
  },
  horizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.grid,
  },
});
