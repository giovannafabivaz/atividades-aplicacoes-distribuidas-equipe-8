/* Layout raiz: apenas renderiza o Stack, ocultando o cabeçalho global
 * para dar liberdade aos sub-layouts (public) e (private).
 * O AppProvider disponibiliza login/cadastro e os dados do app para todas as telas.
 */
import { Stack } from 'expo-router';
import { AppProvider } from '../context/AppContext';

export default function RootLayout() {
  return (
    <AppProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProvider>
  );
}
