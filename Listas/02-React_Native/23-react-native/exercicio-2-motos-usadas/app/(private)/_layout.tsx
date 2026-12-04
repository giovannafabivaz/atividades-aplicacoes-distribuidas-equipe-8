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
        headerStyle: { backgroundColor: '#E65100' },
        headerTintColor: '#fff',
        headerTitleAlign: 'center',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'MotoUsada', headerRight: () => <BotaoSair /> }} />
      <Stack.Screen name="vendedores" options={{ title: 'Vendedores' }} />
      <Stack.Screen name="mensagens" options={{ title: 'Mensagens' }} />
    </Stack>
  );
}
