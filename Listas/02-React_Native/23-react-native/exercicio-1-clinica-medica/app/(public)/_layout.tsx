import { Stack } from 'expo-router';

// Telas públicas (login e cadastro): SEM cabeçalho.
export default function LayoutPublico() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="cadastro" />
    </Stack>
  );
}
