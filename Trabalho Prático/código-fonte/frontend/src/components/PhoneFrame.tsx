import React from 'react';
import { View, StyleSheet, Platform, useWindowDimensions } from 'react-native';

interface PhoneFrameProps {
  children: React.ReactNode;
}

export function PhoneFrame({ children }: PhoneFrameProps) {
  const { width } = useWindowDimensions();

  // Detecta se é app nativo, tela estreita ou navegador de smartphone real
  const isMobileUserAgent =
    Platform.OS === 'web' &&
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );

  const isMobileDevice = Platform.OS !== 'web' || width <= 768 || isMobileUserAgent;

  if (isMobileDevice) {
    return <View style={styles.mobileFullScreen}>{children}</View>;
  }

  return (
    <View style={styles.webWrapper}>
      <View style={styles.phoneFrame}>
        {/* Barra superior de simulação de telemóvel */}
        <View style={styles.speakerNotch} />
        <View style={styles.screenArea}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mobileFullScreen: {
    flex: 1,
    width: '100%',
    minHeight: Platform.OS === 'web' ? ('100dvh' as any) : '100%',
    height: Platform.OS === 'web' ? ('100dvh' as any) : '100%',
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  webWrapper: {
    flex: 1,
    width: '100%',
    height: '100vh' as any,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  phoneFrame: {
    // Um pouco mais baixo (87vh / max 820) e levemente mais largo (proporção ~0.51)
    height: '87vh' as any,
    maxHeight: 820,
    aspectRatio: 1300 / 2556,
    backgroundColor: '#F3F4F6',
    borderRadius: 46,
    borderWidth: 10,
    borderColor: '#1E293B',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.35,
    shadowRadius: 30,
    elevation: 20,
  },
  speakerNotch: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    width: 110,
    height: 18,
    backgroundColor: '#1E293B',
    borderRadius: 9,
    zIndex: 999,
  },
  screenArea: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});