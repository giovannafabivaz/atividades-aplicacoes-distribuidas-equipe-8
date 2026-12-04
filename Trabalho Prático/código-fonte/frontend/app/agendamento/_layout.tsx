import React from 'react';
import { Redirect, Slot } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { rotaInicialPorPerfil } from '../../src/navigation/rotas';

// Protege as telas de agendamento, que ficam fora de (tabs) e não herdam a proteção das abas.
export default function AgendamentoLayout() {
  const { usuario, carregando } = useAuth();

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' }}>
        <ActivityIndicator size="large" color="#15803D" />
      </View>
    );
  }

  if (!usuario || !usuario.token) {
    return <Redirect href="/login" />;
  }

  // Somente o cidadão cria agendamentos; os demais perfis voltam à própria área.
  if (usuario.tipo_perfil !== 'CIDADAO') {
    return <Redirect href={rotaInicialPorPerfil(usuario) as any} />;
  }

  return <Slot />;
}
