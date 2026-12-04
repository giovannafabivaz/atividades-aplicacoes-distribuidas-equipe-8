import { Redirect, Slot } from 'expo-router';
import { useAcessoVerificado } from '../../src/hooks/useAcessoVerificado';
import { TelaAcesso } from '../../src/components/TelaAcesso';

// S3/D7/G8: confirma perfil e homologação no servidor antes de carregar o painel do gestor.
// Gestor não homologado vê "Seu cadastro está em análise"; outros perfis, a tela de bloqueio.
export default function GestorLayout() {
  const { estado, erro } = useAcessoVerificado(['GESTOR', 'ADMINISTRADOR']);

  if (estado === 'sem-sessao') {
    return <Redirect href="/login" />;
  }

  if (estado !== 'permitido') {
    return <TelaAcesso estado={estado} erro={erro} />;
  }

  return <Slot />;
}
