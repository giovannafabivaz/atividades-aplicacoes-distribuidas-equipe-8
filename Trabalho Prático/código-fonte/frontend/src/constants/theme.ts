/**
 * EcoLog Mobile Design System Tokens
 * Baseado estritamente nos protótipos do Figma (Nova Lima - MG)
 */

export const Colors = {
  // Paleta Primária
  primary: '#2D7A4C',
  primaryGradientEnd: '#34A853',
  primaryLight: '#E8F5E9',
  primaryMint: '#D7EEDD',

  // Superfícies e Fundo
  background: '#F8FAF8',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  // Textos
  textPrimary: '#193024',
  textSecondary: '#6C7E74',
  textMuted: '#9AA7A0',
  textLight: '#FFFFFF',

  // Bordas e Divisores
  border: '#E2EBE5',
  borderLight: '#EEF2F0',

  // Estados e Badges
  status: {
    confirmado: {
      background: '#E8F5E9',
      text: '#2D7A4C',
      label: 'CONFIRMADO',
    },
    pendente: {
      background: '#FEF3C7',
      text: '#D97706',
      label: 'PENDENTE',
    },
    concluido: {
      background: '#E8F5E9',
      text: '#2D7A4C',
      label: '✓ Concluído',
    },
    cancelado: {
      background: '#FEE2E2',
      text: '#EF4444',
      label: 'CANCELADO',
    },
  },

  // Ações Específicas
  action: {
    cancelar: {
      background: '#FEE2E2',
      text: '#EF4444',
    },
    reagendar: {
      background: '#E8F5E9',
      text: '#2D7A4C',
    },
  },

  // Gamificação
  gamification: {
    silverBadgeBackground: '#E8F5E9',
    silverBadgeText: '#2D7A4C',
    goldBadgeBackground: '#FEF3C7',
    goldBadgeText: '#B45309',
  },

  // Suporte Semântico
  success: '#2D7A4C',
  warning: '#D97706',
  danger: '#EF4444',
  info: '#2563EB',

categories: {
  eletronicos: { background: '#EEF2FF', text: '#4F46E5', border: '#C7D2FE', label: 'Eletrónicos' },
  oleo: { background: '#FFFBEB', text: '#D97706', border: '#FDE68A', label: 'Óleo Vegetal' },
  roupas: { background: '#FAF5FF', text: '#9333EA', border: '#E9D5FF', label: 'Roupas & Agasalhos' },
  reciclaveis: { background: '#ECFDF5', text: '#059669', border: '#A7F3D0', label: 'Recicláveis' },
  moveis: { background: '#EFEBE9', text: '#6D4C41', border: '#D7CCC8', label: 'Móveis' },
},
};

export const Typography = {
  fontSizes: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 16,
    lg: 18,
    xl: 20,
    titleSmall: 22,
    titleMedium: 26,
    titleLarge: 30,
    titleHero: 32,
  },
  fontWeights: {
    normal: '400' as const,
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },
  lineHeights: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  screenPadding: 20,
  screenPaddingWide: 24,
};

export const BorderRadius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  card: 22,
  cardLarge: 24,
  full: 9999,
};

export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
  },
  floating: {
    shadowColor: '#193024',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
};

export default {
  Colors,
  Typography,
  Spacing,
  BorderRadius,
  Shadows,
};
