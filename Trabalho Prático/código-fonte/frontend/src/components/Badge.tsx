import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { Colors, Typography, BorderRadius } from '../constants/theme';
import { StatusAgendamento } from '../types/api';

interface BadgeProps {
  status?: StatusAgendamento | 'VALIDADO';
  text?: string;
  variant?: 'status' | 'gamification' | 'category' | 'tipo';
  categoryType?: 'eletronicos' | 'oleo' | 'roupas' | 'reciclaveis' | 'moveis';
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  status,
  text,
  variant = 'status',
  categoryType,
  style,
  textStyle,
  icon,
}) => {
  let backgroundColor = Colors.primaryLight;
  let textColor = Colors.primary;
  let label = text || '';

  if (variant === 'status' && status) {
    switch (status) {
      case 'APROVADO':
        backgroundColor = Colors.status.confirmado.background;
        textColor = Colors.status.confirmado.text;
        label = label || 'APROVADO';
        break;
      case 'PENDENTE':
        backgroundColor = Colors.status.pendente.background;
        textColor = Colors.status.pendente.text;
        label = label || Colors.status.pendente.label;
        break;
      case 'CONCLUIDO':
      case 'VALIDADO':
        backgroundColor = Colors.status.concluido.background;
        textColor = Colors.status.concluido.text;
        label = label || Colors.status.concluido.label;
        break;
      case 'CANCELADO':
        backgroundColor = Colors.status.cancelado.background;
        textColor = Colors.status.cancelado.text;
        label = label || Colors.status.cancelado.label;
        break;
    }
  } else if (variant === 'gamification') {
    backgroundColor = Colors.gamification.silverBadgeBackground;
    textColor = Colors.gamification.silverBadgeText;
  } else if (variant === 'tipo') {
    backgroundColor = Colors.primaryLight;
    textColor = Colors.primary;
  } else if (variant === 'category' && categoryType && (Colors as any).categories?.[categoryType]) {
    const cat = (Colors as any).categories[categoryType];
    backgroundColor = cat.background;
    textColor = cat.text;
    label = label || cat.label;
  }

  return (
    <View style={[styles.container, { backgroundColor }, style]}>
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text style={[styles.text, { color: textColor }, textStyle]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
  },
  iconContainer: {
    marginRight: 4,
  },
  text: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.semibold,
    letterSpacing: 0.3,
  },
});