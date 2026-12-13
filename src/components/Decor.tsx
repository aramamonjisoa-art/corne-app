/**
 * Decorative pieces of the Corne look: logo, cherries, goal ring and the
 * black scrolling band.
 */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, fonts } from '@/theme/tokens';

/** Dog-eared corner + "corne." */
export function Logo({ size = 30 }: { size?: number }) {
  const icon = Math.round(size * 0.6);
  return (
    <View style={styles.logo} accessibilityRole="header" accessibilityLabel="corne">
      <Svg width={icon} height={icon} viewBox="0 0 18 18">
        <Path
          d="M2 2 H16 L2 16 Z"
          fill={colors.pink}
          stroke={colors.ink}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      </Svg>
      <Text style={[styles.logoText, { fontSize: size, lineHeight: size * 1.1 }]}>corne.</Text>
    </View>
  );
}

/** Two cherries, the little accent of the visual direction. */
export function Cherries({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 30 30" accessibilityElementsHidden>
      <Path d="M9 19 C11 12 15 7 20 4 M22 19 C21 13 20 8 20 4" fill="none" stroke="#3D5A2A" strokeWidth={1.5} />
      <Path d="M20 4 c3 -2 6 -1 7 1 c-3 1 -5 1 -7 -1z" fill="#7BA05B" stroke={colors.ink} strokeWidth={1} />
      <Circle cx={9} cy={22} r={5} fill={colors.cherry} stroke={colors.ink} strokeWidth={1.2} />
      <Circle cx={22} cy={22} r={5} fill={colors.cherry} stroke={colors.ink} strokeWidth={1.2} />
      <Circle cx={7.5} cy={20.5} r={1.2} fill={colors.paper} />
      <Circle cx={20.5} cy={20.5} r={1.2} fill={colors.paper} />
    </Svg>
  );
}

/** Ring showing how much of the yearly goal is done. */
export function GoalRing({ percent, size = 64 }: { percent: number; size?: number }) {
  const stroke = size * 0.11;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const done = (Math.max(0, Math.min(100, percent)) / 100) * circumference;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill={colors.card} stroke={colors.card} strokeWidth={stroke} />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colors.ink}
          strokeWidth={stroke}
          strokeDasharray={`${done} ${circumference}`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={[styles.ringText, { fontSize: size / 4 }]}>{Math.round(percent)}%</Text>
      </View>
    </View>
  );
}

/** Black band with a message that scrolls forever. */
export function Ticker({ items }: { items: string[] }) {
  // Non-breaking spaces so the browser keeps the gap between two copies.
  const text = `${items.join('\u00A0✦ ')}\u00A0✦\u00A0`.toUpperCase();
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!width) return;
    x.setValue(0);
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: -width,
        duration: width * 40,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [width, x]);

  return (
    <View style={styles.ticker} accessibilityRole="text" accessibilityLabel={items.join(', ')}>
      <Animated.View style={[styles.tickerRow, { transform: [{ translateX: x }] }]}>
        {[0, 1, 2, 3].map((i) => (
          <Text
            key={i}
            style={styles.tickerText}
            numberOfLines={1}
            onLayout={i === 0 ? (e) => setWidth(e.nativeEvent.layout.width) : undefined}
          >
            {text}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  logoText: { fontFamily: fonts.serif, color: colors.ink },
  center: { alignItems: 'center', justifyContent: 'center' },
  ringText: { fontFamily: fonts.display, color: colors.ink },
  ticker: { backgroundColor: colors.ink, overflow: 'hidden', paddingVertical: 7 },
  tickerRow: { flexDirection: 'row', width: 10000 },
  tickerText: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    letterSpacing: 1.5,
    color: colors.onInk,
    flexShrink: 0,
  },
});
