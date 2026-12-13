import { ComponentRef, useRef } from 'react';
import { GestureResponderEvent, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme/tokens';

const STAR = 'M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z';

function Star({ size, filled }: { size: number; filled: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={STAR}
        fill={filled ? colors.cherry : colors.card}
        stroke={colors.ink}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** One star, filled from the left by `fraction` (0 to 1). */
function PartialStar({ size, fraction }: { size: number; fraction: number }) {
  return (
    <View style={{ width: size, height: size }}>
      <Star size={size} filled={false} />
      {fraction > 0 && (
        <View style={[StyleSheet.absoluteFill, { width: size * fraction, overflow: 'hidden' }]}>
          <Star size={size} filled />
        </View>
      )}
    </View>
  );
}

/** Five stars showing a rating stored as quarter stars (0 to 20). */
export function Stars({ rating, size = 26, gap = 4 }: { rating: number; size?: number; gap?: number }) {
  return (
    <View
      style={[styles.row, { gap }]}
      accessibilityRole="image"
      accessibilityLabel={`note : ${rating / 4} sur 5`}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <PartialStar key={i} size={size} fraction={Math.max(0, Math.min(1, (rating - i * 4) / 4))} />
      ))}
    </View>
  );
}

/**
 * Rating input: tap or slide across the stars; each star splits into
 * quarters. Calls onChange while sliding and onCommit when the finger lifts.
 */
export function StarInput({
  value,
  onChange,
  onCommit,
  size = 36,
  gap = 6,
}: {
  value: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  size?: number;
  gap?: number;
}) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const origin = useRef(0);
  const width = size * 5 + gap * 4;
  const shown = value;

  const valueAt = (pageX: number) => {
    const x = pageX - origin.current;
    // Map the x position to quarter stars, accounting for the gaps between stars.
    const star = Math.floor(x / (size + gap));
    const inStar = Math.max(0, Math.min(1, (x - star * (size + gap)) / size));
    const quarters = Math.ceil(inStar * 4);
    return Math.max(1, Math.min(20, star * 4 + quarters));
  };

  const update = (e: GestureResponderEvent) => {
    const next = valueAt(e.nativeEvent.pageX);
    onChange(next);
    return next;
  };

  return (
    <View
      ref={ref}
      style={{ width }}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        const pageX = e.nativeEvent.pageX;
        ref.current?.measureInWindow((x) => {
          origin.current = x;
          onChange(valueAt(pageX));
        });
      }}
      onResponderMove={update}
      onResponderRelease={(e) => onCommit?.(update(e))}
      accessibilityRole="adjustable"
      accessibilityLabel="ta note"
      accessibilityValue={{ min: 0, max: 5, now: shown / 4 }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const next = Math.max(1, Math.min(20, shown + (e.nativeEvent.actionName === 'increment' ? 1 : -1)));
        onChange(next);
        onCommit?.(next);
      }}
    >
      <View pointerEvents="none">
        <Stars rating={shown} size={size} gap={gap} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
