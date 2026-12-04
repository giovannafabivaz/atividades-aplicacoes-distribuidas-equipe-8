import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { EcoLogTheme } from '../src/constants/ecoLogTheme';
import { useAuth } from '../src/context/AuthContext';
import { rotaInicialPorPerfil } from '../src/navigation/rotas';

const C = EcoLogTheme.colors;

// S6: página própria para rotas inexistentes, sem link para o mapa de telas (_sitemap).
export default function PaginaNaoEncontrada() {
  const { usuario } = useAuth();
  const destino = usuario?.token ? rotaInicialPorPerfil(usuario) : '/';

  return (
    <View style={styles.centro}>
      <Stack.Screen options={{ title: 'Página não encontrada' }} />
      <View style={styles.card}>
        <View style={styles.iconeCirculo}>
          <Ionicons name="compass-outline" size={28} color={C.primary} />
        </View>
        <Text style={styles.titulo}>Página não encontrada</Text>
        <Text style={styles.texto}>O endereço acessado não existe ou foi removido.</Text>
        <Pressable style={styles.botao} onPress={() => router.replace(destino as any)}>
          <Text style={styles.botaoTexto}>Voltar ao início</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: C.background },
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
  texto: { fontSize: 14, color: C.textSecondary, textAlign: 'center', marginTop: 8 },
  botao: {
    marginTop: 20,
    alignSelf: 'stretch',
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  botaoTexto: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
