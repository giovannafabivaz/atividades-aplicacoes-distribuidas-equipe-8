import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Image,
} from 'react-native';
import {
  useRouter,
  useLocalSearchParams,
} from 'expo-router';

import { useAuth } from '../src/context/AuthContext';

interface SplashProps {
  onFinish?: () => void;
  tempoEsperaMs?: number;
}

export default function SplashScreen({
  onFinish,
  tempoEsperaMs = 1800,
}: SplashProps) {
  const router = useRouter();

  const { usuario, carregando, autenticado } = useAuth() as any;

  // Aliases de compatibilidade para atender às checagens do efeito
  const loading = carregando;
  const token = usuario?.token || (autenticado ? 'token-ativo' : null);

  const params = useLocalSearchParams<{
    destino?: string;
    email?: string;
    mensagem?: string;
  }>();

  const dot1Opacity = useRef(new Animated.Value(0.3)).current;
  const dot2Opacity = useRef(new Animated.Value(0.3)).current;
  const dot3Opacity = useRef(new Animated.Value(0.3)).current;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    const entrada = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
    ]);

    const pontos = Animated.loop(
      Animated.sequence([
        Animated.timing(dot1Opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(dot2Opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(dot3Opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(dot1Opacity, {
          toValue: 0.3,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(dot2Opacity, {
          toValue: 0.3,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(dot3Opacity, {
          toValue: 0.3,
          duration: 250,
          useNativeDriver: true,
        }),
      ])
    );

    entrada.start();
    pontos.start();

    return () => {
      entrada.stop();
      pontos.stop();
    };
  }, [
    fadeAnim,
    scaleAnim,
    dot1Opacity,
    dot2Opacity,
    dot3Opacity,
  ]);

  useEffect(() => {
    // Não decide a rota antes de recuperar a sessão salva.
    if (loading) {
      return;
    }

    const timer = setTimeout(() => {
      if (onFinish) {
        onFinish();
        return;
      }

      // Mantém os destinos especiais já usados pelo aplicativo.
      if (params.destino === 'login') {
        router.replace({
          pathname: '/(auth)/login',
          params: {
            email: params.email || '',
          },
        });
        return;
      }

      // Se não há sessão, abre o login.
      if (!token || !usuario) {
        router.replace('/(auth)/login');
        return;
      }

      // Administrador homologado.
      if (
        usuario.tipo_perfil === 'ADMINISTRADOR' &&
        usuario.status_homologacao === 'HOMOLOGADO'
      ) {
        router.replace('/admin');
        return;
      }

      // Gestor homologado.
      if (
        usuario.tipo_perfil === 'GESTOR' &&
        usuario.status_homologacao === 'HOMOLOGADO'
      ) {
        router.replace('/gestor');
        return;
      }

      // Cidadão.
      if (usuario.tipo_perfil === 'CIDADAO') {
        if (params.destino === 'agenda') {
          router.replace('/(tabs)/agenda');
        } else {
          router.replace('/(tabs)');
        }
        return;
      }

      // Outros perfis ou contas ainda não homologadas.
      router.replace('/(auth)/login');
    }, tempoEsperaMs);

    return () => clearTimeout(timer);
  }, [
    loading,
    token,
    usuario,
    params.destino,
    params.email,
    onFinish,
    tempoEsperaMs,
    router,
  ]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.contentWrapper,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Image
          source={require('../assets/LogoEcolog.png')}
          style={styles.logoImage}
          resizeMode="contain"
        />

        <Text style={styles.brandTitle}>
          EcoLog
        </Text>

        <Text style={styles.tagline}>
          {params.mensagem
            ? params.mensagem
            : 'Recicle. Doe. Transforme.'}
        </Text>

        <View style={styles.dotsRow}>
          <Animated.View
            style={[
              styles.dot,
              { opacity: dot1Opacity },
            ]}
          />

          <Animated.View
            style={[
              styles.dot,
              { opacity: dot2Opacity },
            ]}
          />

          <Animated.View
            style={[
              styles.dot,
              { opacity: dot3Opacity },
            ]}
          />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  contentWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoImage: {
    width: 120,
    height: 120,
    marginBottom: 16,
  },

  brandTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: '#225B34',
    letterSpacing: -0.5,
    marginBottom: 6,
  },

  tagline: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2D8A4E',
    marginBottom: 36,
    textAlign: 'center',
    paddingHorizontal: 20,
  },

  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#4E9867',
  },
});