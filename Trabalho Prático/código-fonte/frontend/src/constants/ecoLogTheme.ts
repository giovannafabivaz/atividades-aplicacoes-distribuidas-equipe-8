export const EcoLogTheme = {
  colors: {
    primary: '#2D7A4C',
    primaryGradientEnd: '#34A853',
    primaryDark: '#193024',
    primaryLight: '#E8F5E9',
    primaryMint: '#D7EEDD',

    background: '#F8FAF8',
    surface: '#FFFFFF',
    text: '#193024',
    textSecondary: '#6C7E74',
    muted: '#9AA7A0',

    border: '#E2EBE5',
    borderLight: '#EEF2F0',

    successBackground: '#E8F5E9',
    successText: '#2D7A4C',

    warningBackground: '#FEF3C7',
    warningText: '#D97706',

    dangerBackground: '#FEE2E2',
    dangerText: '#EF4444',
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    screenPadding: 20,
    screenPaddingWide: 24,
  },

  radius: {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 18,
    xl: 22,
    cardLarge: 24,
    full: 9999,
  },

  typography: {
    small: 13,
    body: 15,
    subtitle: 18,
    title: 26,
    titleSmall: 22,
    titleMedium: 26,
    titleLarge: 30,
    titleHero: 32,
  },

  shadows: {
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
  },
} as const;
