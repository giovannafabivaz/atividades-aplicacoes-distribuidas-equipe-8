import { Pressable, Text } from 'react-native';
import { Stack, Redirect } from 'expo-router';
import { useApp } from '../../context/AppContext';

function BotaoSair() {
  const { logout } = useApp();
  return (
    <Pressable onPress={logout}>
      <Text style={{ color: '#fff', fontWeight: '600' }}>Sair</Text>
    </Pressable>
  );
}

// Telas privadas: todas compartilham o mesmo cabeçalho com cor customizada.
export default function LayoutPrivado() {
  const { usuario } = useApp();

  // Sem usuário logado, volta para o login
  if (!usuario) {
    return <Redirect href="/login" />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#00897B' },
        headerTintColor: '#fff',
        headerTitleAlign: 'center',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Clínica Vida', headerRight: () => <BotaoSair /> }} />
      <Stack.Screen name="profissionais" options={{ title: 'Profissionais' }} />
      <Stack.Screen name="agenda" options={{ title: 'Agenda' }} />
    </Stack>
  );
}
