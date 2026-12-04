import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Slot } from 'expo-router';
import { AuthProvider } from '../src/context/AuthContext';
import { PhoneFrame } from '../src/components/PhoneFrame';

export default function RootLayout() {
  return (
    <AuthProvider>
      {Platform.OS === 'web' && (
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root, #__next {
                background-color: #FFFFFF !important;
                background: #FFFFFF !important;
                margin: 0 !important;
                padding: 0 !important;
                width: 100vw !important;
                min-height: 100vh !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
              }
              * {
                scrollbar-width: none !important;
                -ms-overflow-style: none !important;
              }
              *::-webkit-scrollbar {
                display: none !important;
                width: 0 !important;
                height: 0 !important;
              }
            `,
          }}
        />
      )}

      {Platform.OS === 'web' ? (
        <View style={styles.webWrapper}>
          <PhoneFrame>
            <Slot />
          </PhoneFrame>
        </View>
      ) : (
        <Slot />
      )}
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  webWrapper: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF', 
  },
});