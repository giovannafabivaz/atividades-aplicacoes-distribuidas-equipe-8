/* Layout raiz: renderiza o Stack sem cabeçalho (as abas ficam no grupo (tabs))
 * e disponibiliza os dados do CRUD para todas as telas através do CrudProvider.
 */
import { Stack } from 'expo-router';
import { CrudProvider } from '../context/CrudContext';

export default function RootLayout() {
  return (
    <CrudProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </CrudProvider>
  );
}
