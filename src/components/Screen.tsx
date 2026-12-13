import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GridPaper } from '@/components/GridPaper';
import { colors, space } from '@/theme/tokens';

type Props = {
  children?: ReactNode;
  /** Fixed content above the scrolling part (header, band). */
  top?: ReactNode;
  /** Fixed content pinned to the bottom (main button). */
  footer?: ReactNode;
  /** Leaves room for the floating tab bar. */
  withTabBar?: boolean;
  /** Padding around the scrolling content. */
  padded?: boolean;
};

/** Shared screen frame: notebook paper, safe areas, scrolling content. */
export function Screen({ children, top, footer, withTabBar, padded = true }: Props) {
  return (
    <View style={styles.root}>
      <GridPaper />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.safe}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {top}
          <ScrollView
            contentContainerStyle={[
              padded && styles.padded,
              { paddingBottom: withTabBar ? 120 : space.xl },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  safe: { flex: 1 },
  padded: { paddingHorizontal: 20, paddingTop: space.sm, gap: 14 },
  footer: { paddingHorizontal: 20, paddingTop: space.sm, paddingBottom: space.lg, gap: 10 },
});
