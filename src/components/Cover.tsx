import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { borders, colors, fonts, radii } from '@/theme/tokens';

/** Background colours for generated covers. */
export const COVER_COLORS = [
  '#2F5D50', '#7A2E3A', '#25406B', '#B0563A', '#3B3B3B',
  '#8A6A12', '#C8642E', '#6B3A6E', '#1F5A4E',
];

/** The four colours offered when you add a book by hand. */
export const MANUAL_COVER_COLORS = [
  { color: '#25406B', label: 'bleu nuit' },
  { color: '#7A2E3A', label: 'bordeaux' },
  { color: '#2F5D50', label: 'sapin' },
  { color: '#C8642E', label: 'orange' },
];

/**
 * A generated cover chosen by hand is stored in `editions.cover_url` as
 * "corne:#25406B", so no extra column is needed.
 */
export function generatedCoverUrl(color: string) {
  return `corne:${color}`;
}

const SHAPE_COLORS = ['#F2C94C', colors.pink, colors.blue, colors.green, colors.paper];

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function Pictogram({ kind, color, size }: { kind: number; color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {kind === 0 && <Circle cx={20} cy={20} r={11} fill={color} />}
      {kind === 1 && <Path d="M20 7 L33 31 H7 Z" fill={color} />}
      {kind === 2 && (
        <Path d="M20 5 L24 16 L35 16 L26 23 L29 34 L20 27 L11 34 L14 23 L5 16 L16 16 Z" fill={color} />
      )}
      {kind === 3 && <Path d="M25 6 A14 14 0 1 0 34 26 A11 11 0 1 1 25 6Z" fill={color} />}
      {kind === 4 && (
        <Path d="M4 22 Q10 14 16 22 T28 22 T40 22" fill="none" stroke={color} strokeWidth={3.5} />
      )}
      {kind === 5 && <Rect x={9} y={9} width={22} height={22} fill={color} transform="rotate(12 20 20)" />}
      {kind === 6 && <Path d="M20 6 C26 16 29 21 29 25 A9 9 0 0 1 11 25 C11 21 14 16 20 6Z" fill={color} />}
      {kind === 7 && (
        <Path
          d="M5 14 H26 a4 4 0 1 0 -4 -4 M5 21 H32 a4 4 0 1 1 -4 4 M5 28 H20"
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}

type Props = {
  title: string;
  coverUrl?: string | null;
  width: number;
  /** Height defaults to the usual book ratio. */
  height?: number;
  /** Hides the hard shadow, for very small covers. */
  flat?: boolean;
};

/**
 * Book cover: the real image when there is one, otherwise a generated cover
 * (flat colour, pictogram and title), as in the visual direction.
 */
export function Cover({ title, coverUrl, width, height, flat }: Props) {
  const h = height ?? Math.round(width * 1.45);
  const [failed, setFailed] = useState(false);
  const isImage = !!coverUrl && !coverUrl.startsWith('corne:') && !failed;

  const seed = hash(title);
  const background = coverUrl?.startsWith('corne:')
    ? coverUrl.slice('corne:'.length)
    : COVER_COLORS[seed % COVER_COLORS.length];
  const shapeColor = SHAPE_COLORS[seed % SHAPE_COLORS.length];
  const titleSize = Math.max(7, Math.round(width / 7.5));

  return (
    <View style={{ width: flat ? width : width + 3, height: flat ? h : h + 3 }}>
      {/* Hard offset shadow, drawn as a solid ink block like in the mockups. */}
      {!flat && <View style={[styles.shadow, { width, height: h }]} />}
      <View style={[styles.cover, { width, height: h, backgroundColor: background }]}>
      {isImage ? (
        <Image
          source={{ uri: coverUrl! }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <>
          <View style={[styles.picto, { top: h * 0.2 }]}>
            <Pictogram kind={seed % 8} color={shapeColor} size={Math.round(width * 0.42)} />
          </View>
          <Text
            style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 1.05 }]}
            numberOfLines={3}
          >
            {title}
          </Text>
        </>
      )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    borderWidth: borders.width,
    borderColor: borders.color,
    borderRadius: radii.cover,
    overflow: 'hidden',
    flexShrink: 0,
  },
  shadow: {
    position: 'absolute',
    left: 3,
    top: 3,
    borderRadius: radii.cover,
    backgroundColor: colors.ink,
  },
  picto: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  title: {
    position: 'absolute',
    left: 7,
    right: 5,
    bottom: 7,
    fontFamily: fonts.serif,
    color: colors.onInk,
  },
});
