import { Redirect, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';
import { useAcessoVerificado } from '../../src/hooks/useAcessoVerificado';
import { TelaAcesso } from '../../src/components/TelaAcesso';

// S3/D7: o perfil é confirmado no servidor (GET /api/usuarios/me) antes de abrir qualquer tela
// do painel, para não confiar no objeto salvo no navegador nem chamar rotas de outro perfil.
export default function AdminLayout() {
  const { estado, erro } = useAcessoVerificado(['ADMINISTRADOR']);

  if (estado === 'sem-sessao') {
    return <Redirect href="/login" />;
  }

  if (estado !== 'permitido') {
    return <TelaAcesso estado={estado} erro={erro} />;
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        flex: 1,
        backgroundColor: EcoLogTheme.colors.background,
      }}
    >
      <Stack screenOptions={{ headerShown: false }} />
    </SafeAreaView>
  );
}
