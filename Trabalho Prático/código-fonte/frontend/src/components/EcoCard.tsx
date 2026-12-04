import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { EcoLogTheme } from '../constants/ecoLogTheme';

type EcoCardProps = {
  children: ReactNode;
  style?: ViewStyle;
};

export function EcoCard({ children, style }: EcoCardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderColor: EcoLogTheme.colors.border,
    borderWidth: 1,
    borderRadius: EcoLogTheme.radius.lg,
    padding: EcoLogTheme.spacing.lg,
    ...EcoLogTheme.shadows.card,
  },
});
