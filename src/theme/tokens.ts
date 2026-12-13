/**
 * Corne design tokens.
 *
 * Every screen and component reads its colours, fonts, sizes and shapes from
 * here, never from hard-coded values. V1 ships a single theme (the "reading
 * notebook" look); V2 settings such as dark mode or an accent colour will add
 * new token sets without touching the screens.
 */

export const colors = {
  /** Cream notebook paper behind every screen. */
  paper: '#FBF7EF',
  /** Fine grid lines drawn on the paper. */
  grid: '#EDE5D6',
  /** Main text, outlines, black bands and the tab bar. */
  ink: '#1A1A1A',
  /** Secondary text. */
  inkSoft: '#5C574F',
  /** Text on ink backgrounds. */
  onInk: '#FBF7EF',
  /** Plain card background. */
  card: '#FFFDF8',
  /** Pastel card fills. */
  pink: '#F5B8C9',
  blue: '#BFDDE8',
  green: '#C5DE9A',
  /** Accent for stars, cherries and highlights. */
  cherry: '#D7263D',
} as const;

/** Font family names, as registered in src/app/_layout.tsx. */
export const fonts = {
  /** Contrasted serif for book titles and section titles. */
  serif: 'DMSerifDisplay_400Regular',
  serifItalic: 'DMSerifDisplay_400Regular_Italic',
  /** Very bold grotesque for greetings and big numbers. */
  display: 'ArchivoBlack_400Regular',
  /** Typewriter face for small capital labels and metadata. */
  mono: 'CourierPrime_400Regular',
  monoBold: 'CourierPrime_700Bold',
} as const;

export const fontSizes = {
  label: 12,
  body: 15,
  title: 22,
  heading: 30,
  hero: 44,
} as const;

/** Spacing scale in steps of 4. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  pill: 999,
  card: 16,
  cover: 6,
} as const;

export const borders = {
  /** Every card and pill has a thin ink outline and no shadow. */
  width: 1.5,
  color: colors.ink,
} as const;

/** Size of one square of the notebook grid. */
export const gridSize = 20;

export const theme = { colors, fonts, fontSizes, space, radii, borders, gridSize };
export type Theme = typeof theme;
