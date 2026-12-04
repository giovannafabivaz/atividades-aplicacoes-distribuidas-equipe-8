import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Shadows, BorderRadius } from '../constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  rightElement?: React.ReactNode;
  variant?: 'gradient' | 'plain';
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  rightElement,
  variant = 'gradient',
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  if (variant === 'plain') {
    return (
      <View style={[styles.plainContainer, { paddingTop: Math.max(insets.top + 16, 44) }]}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.contentRow}>
          {showBack && (
            <TouchableOpacity
              onPress={handleBack}
              style={styles.backButtonPlain}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
          )}
          <View style={styles.titleWrapper}>
            <Text style={styles.plainTitle} numberOfLines={1}>{title}</Text>
            {subtitle && <Text style={styles.plainSubtitle} numberOfLines={1}>{subtitle}</Text>}
          </View>
          {rightElement && <View style={styles.rightWrapper}>{rightElement}</View>}
        </View>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={[Colors.primary, Colors.primaryGradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[
        styles.gradientContainer,
        { paddingTop: Math.max(insets.top + 18, 48) },
        Shadows.header,
      ]}
    >
      <StatusBar barStyle="light-content" />
      <View style={styles.contentRow}>
        {showBack && (
          <TouchableOpacity
            onPress={handleBack}
            style={styles.backButtonGradient}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={22} color={Colors.textLight} />
          </TouchableOpacity>
        )}
        <View style={styles.titleWrapper}>
          <Text style={styles.gradientTitle} numberOfLines={1}>{title}</Text>
          {subtitle && <Text style={styles.gradientSubtitle} numberOfLines={1}>{subtitle}</Text>}
        </View>
        {rightElement && <View style={styles.rightWrapper}>{rightElement}</View>}
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientContainer: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: 28,
    borderBottomLeftRadius: BorderRadius.cardLarge,
    borderBottomRightRadius: BorderRadius.cardLarge,
  },
  plainContainer: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: 16,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButtonGradient: {
    marginRight: 12,
    width: 38,
    height: 38,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPlain: {
    marginRight: 12,
    width: 38,
    height: 38,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  titleWrapper: {
    flex: 1,
  },
  gradientTitle: {
    fontSize: Typography.fontSizes.titleSmall,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.textLight,
  },
  gradientSubtitle: {
    fontSize: Typography.fontSizes.xs + 1,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
  },
  plainTitle: {
    fontSize: Typography.fontSizes.titleSmall,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.textPrimary,
  },
  plainSubtitle: {
    fontSize: Typography.fontSizes.xs + 1,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  rightWrapper: {
    marginLeft: 12,
  },
});