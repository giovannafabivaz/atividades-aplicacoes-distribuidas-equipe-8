import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { EcoLogTheme } from '../constants/ecoLogTheme';
import { useAuth } from '../context/AuthContext';
import { rotaInicialPorPerfil } from '../navigation/rotas';
import type { EstadoAcesso } from '../hooks/useAcessoVerificado';

const C = EcoLogTheme.colors;

/** Telas padronizadas para verificação, bloqueio por perfil e cadastro em análise (D7/G5/G8). */
export function TelaAcesso({ estado, erro }: { estado: EstadoAcesso; erro?: string }) {
  const { usuario, logout } = useAuth();

  const sair = async () => {
    await logout();
    router.replace('/login');
  };

  if (estado === 'verificando') {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  const conteudo =
    estado === 'nao-homologado'
      ? {
          icone: 'hourglass-outline' as const,
          titulo: 'Seu cadastro está em análise',
          texto:
            'Usuário ainda não homologado. Um administrador precisa validar seu cadastro de gestor. ' +
            'Você receberá acesso ao painel assim que ele for aprovado.',
        }
      : estado === 'erro'
        ? {
            icone: 'cloud-offline-outline' as const,
            titulo: 'Não foi possível verificar seu acesso',
            texto: erro || 'Tente novamente em instantes.',
          }
        : {
            icone: 'lock-closed-outline' as const,
            titulo: 'Acesso restrito',
            texto: 'Esta área não está disponível para o seu perfil.',
          };

  return (
    <View style={styles.centro}>
      <View style={styles.card}>
        <View style={styles.iconeCirculo}>
          <Ionicons name={conteudo.icone} size={28} color={C.primary} />
        </View>
        <Text style={styles.titulo}>{conteudo.titulo}</Text>
        <Text style={styles.texto}>{conteudo.texto}</Text>
        {estado === 'perfil' ? (
          <Pressable
            style={styles.botaoPrimario}
            onPress={() => router.replace(rotaInicialPorPerfil(usuario) as any)}
          >
            <Text style={styles.botaoPrimarioTexto}>Voltar ao início</Text>
          </Pressable>
        ) : null}
        <Pressable style={styles.botaoSecundario} onPress={() => void sair()}>
          <Text style={styles.botaoSecundarioTexto}>Sair</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: C.background,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: C.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    padding: 24,
    alignItems: 'center',
  },
  iconeCirculo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: C.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  titulo: { fontSize: 20, fontWeight: '800', color: C.text, textAlign: 'center' },
  texto: {
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  botaoPrimario: {
    marginTop: 20,
    alignSelf: 'stretch',
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  botaoPrimarioTexto: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  botaoSecundario: {
    marginTop: 10,
    alignSelf: 'stretch',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  botaoSecundarioTexto: { color: C.text, fontWeight: '700', fontSize: 15 },
});
