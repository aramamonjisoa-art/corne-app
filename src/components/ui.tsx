/**
 * Small building blocks of the Corne look: pills, buttons, cards, stickers,
 * labels. Every value comes from the design tokens.
 */
import Feather from '@expo/vector-icons/Feather';
import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';

import { borders, colors, fonts, fontSizes, radii, space } from '@/theme/tokens';

export type IconName = keyof typeof Feather.glyphMap;

/** Small typewriter label in capitals. */
export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

/** Body text in the typewriter face. */
export function Body({
  children,
  bold,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  bold?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text numberOfLines={numberOfLines} style={[styles.body, bold && styles.bold, style]}>
      {children}
    </Text>
  );
}

/** Big bold word on a pink (or other) highlight, like "bonsoir". */
export function Highlight({
  children,
  size = fontSizes.hero,
  color = colors.pink,
}: {
  children: ReactNode;
  size?: number;
  color?: string;
}) {
  return (
    <View style={[styles.highlight, { backgroundColor: color }]}>
      <Text style={[styles.highlightText, { fontSize: size, lineHeight: size * 1.15 }]}>{children}</Text>
    </View>
  );
}

type PillProps = {
  children: ReactNode;
  onPress?: () => void;
  selected?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  small?: boolean;
  accessibilityLabel?: string;
  disabled?: boolean;
};

/** Rounded outlined pill, used for filters, chips and small actions. */
export function Pill({
  children,
  onPress,
  selected,
  color,
  style,
  textStyle,
  small,
  accessibilityLabel,
  disabled,
}: PillProps) {
  const background = selected ? colors.ink : (color ?? colors.card);
  const content = (
    <Text
      style={[styles.pillText, small && styles.pillTextSmall, selected && { color: colors.onInk }, textStyle]}
      numberOfLines={1}
    >
      {children}
    </Text>
  );
  const pillStyle = [styles.pill, small && styles.pillSmall, { backgroundColor: background }, style];
  if (!onPress) return <View style={pillStyle}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [pillStyle, (pressed || disabled) && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

/** Big black rounded button (or cream with `light`). */
export function Button({
  children,
  onPress,
  light,
  loading,
  disabled,
  style,
}: {
  children: ReactNode;
  onPress: () => void;
  light?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        light && styles.buttonLight,
        (pressed || disabled) && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={light ? colors.ink : colors.onInk} />
      ) : (
        <Text style={[styles.buttonText, light && { color: colors.ink }]}>{children}</Text>
      )}
    </Pressable>
  );
}

/** Round outlined button with an icon (back, close, edit, search). */
export function IconButton({
  icon,
  onPress,
  label,
  color = colors.card,
  size = 44,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  color?: string;
  size?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, backgroundColor: color },
        pressed && styles.pressed,
      ]}
    >
      <Feather name={icon} size={20} color={colors.ink} />
    </Pressable>
  );
}

/** Outlined card with rounded corners and no shadow. */
export function Card({
  children,
  color = colors.card,
  style,
  onPress,
  dashed,
}: {
  children: ReactNode;
  color?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  dashed?: boolean;
}) {
  const cardStyle = [styles.card, dashed && styles.dashed, { backgroundColor: color }, style];
  if (!onPress) return <View style={cardStyle}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [cardStyle, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

/** Tilted label, like a sticker stuck on the page. */
export function Sticker({
  children,
  color = colors.blue,
  rotate = 8,
  style,
}: {
  children: ReactNode;
  color?: string;
  rotate?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sticker, { backgroundColor: color, transform: [{ rotate: `${rotate}deg` }] }, style]}>
      <Text style={styles.stickerText}>{children}</Text>
    </View>
  );
}

/** Screen header with a round button on each side and a label in the middle. */
export function Header({
  label,
  left,
  right,
}: {
  label?: string;
  left?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerSide}>{left}</View>
      {label ? <Label style={styles.headerLabel}>{label}</Label> : null}
      <View style={[styles.headerSide, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

/** Thin progress bar with an ink fill. */
export function ProgressBar({ percent, height = 9 }: { percent: number; height?: number }) {
  const width = `${Math.max(0, Math.min(100, percent))}%` as const;
  return (
    <View style={[styles.progress, { height }]}>
      <View style={[styles.progressFill, { width }]} />
    </View>
  );
}

/** Centered spinner while a screen loads. */
export function Loading() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.ink} />
    </View>
  );
}

/** Error line in Corne's voice. */
export function ErrorText({ children }: { children: ReactNode }) {
  return <Text style={styles.error}>{children}</Text>;
}

/** Empty list: a short sentence and an optional action. */
export function Empty({
  text,
  action,
  onAction,
}: {
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <Card dashed style={styles.empty}>
      <Text style={styles.emptyText}>{text}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button">
          <Text style={styles.link}>{action}</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

/** Underlined bold text link. */
export function TextLink({
  children,
  onPress,
  style,
}: {
  children: ReactNode;
  onPress: () => void;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <Text onPress={onPress} accessibilityRole="link" style={[styles.link, style]}>
      {children}
    </Text>
  );
}

/** Labelled text field. Text is 16 px so iPhone Safari doesn't zoom in. */
export function Field({
  label,
  style,
  ...input
}: TextInputProps & { label: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: 5 }, style]}>
      <Label style={{ fontSize: 10 }}>{label}</Label>
      <TextInput
        placeholderTextColor={colors.inkSoft}
        accessibilityLabel={label}
        {...input}
        style={inputStyle}
      />
    </View>
  );
}

export const inputStyle: TextStyle = {
  borderWidth: borders.width,
  borderColor: borders.color,
  borderRadius: 12,
  backgroundColor: colors.card,
  paddingVertical: 10,
  paddingHorizontal: 11,
  fontFamily: fonts.mono,
  fontSize: 16,
  color: colors.ink,
};

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: colors.ink,
  },
  body: { fontFamily: fonts.mono, fontSize: 13, color: colors.ink },
  bold: { fontFamily: fonts.monoBold },
  highlight: { alignSelf: 'flex-start', paddingHorizontal: space.sm },
  highlightText: { fontFamily: fonts.display, color: colors.ink, letterSpacing: -0.5 },
  pill: {
    borderWidth: borders.width,
    borderColor: borders.color,
    borderRadius: radii.pill,
    paddingVertical: 7,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 34,
  },
  pillSmall: { paddingVertical: 3, paddingHorizontal: 9, minHeight: 0 },
  pillText: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.ink },
  pillTextSmall: { fontSize: 11 },
  pressed: { opacity: 0.6 },
  button: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.ink,
    borderWidth: borders.width,
    borderColor: borders.color,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  buttonLight: { backgroundColor: colors.card },
  buttonText: { fontFamily: fonts.display, fontSize: 15, color: colors.onInk },
  iconButton: {
    borderRadius: radii.pill,
    borderWidth: borders.width,
    borderColor: borders.color,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderWidth: borders.width,
    borderColor: borders.color,
    borderRadius: radii.card,
  },
  dashed: { borderStyle: 'dashed', borderRadius: 12 },
  sticker: {
    alignSelf: 'flex-start',
    borderWidth: borders.width,
    borderColor: borders.color,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  stickerText: {
    fontFamily: fonts.monoBold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    textAlign: 'center',
    color: colors.ink,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: space.lg,
  },
  headerSide: { minWidth: 44, flexShrink: 0 },
  headerLabel: { fontSize: 10, flex: 1, textAlign: 'center' },
  progress: {
    borderWidth: borders.width,
    borderColor: borders.color,
    borderRadius: radii.pill,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.ink },
  loading: { padding: space.xxl, alignItems: 'center' },
  error: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.cherry },
  empty: { padding: space.lg, gap: space.sm, backgroundColor: colors.card },
  emptyText: { fontFamily: fonts.mono, fontSize: 13, color: colors.ink, lineHeight: 18 },
  link: {
    fontFamily: fonts.monoBold,
    fontSize: 12,
    color: colors.ink,
    textDecorationLine: 'underline',
  },
});
