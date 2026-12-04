import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usuariosAPI } from '../services/api';
import { mensagemDaApi, statusDoErro } from '../services/erros';

export type EstadoAcesso =
  | 'verificando'
  | 'permitido'
  | 'sem-sessao'
  | 'perfil'
  | 'nao-homologado'
  | 'erro';

/**
 * S3/D7: confirma no servidor (GET /api/usuarios/me) o perfil e a homologação antes de liberar
 * uma área restrita, em vez de confiar no objeto salvo no navegador. Também corrige o objeto
 * local quando ele diverge do servidor (perfil adulterado ou homologação recente).
 */
export function useAcessoVerificado(perfisPermitidos: string[]) {
  const { usuario, carregando, setUsuario } = useAuth();
  const [estado, setEstado] = useState<EstadoAcesso>('verificando');
  const [erro, setErro] = useState('');
  const chavePerfis = perfisPermitidos.join(',');

  useEffect(() => {
    if (carregando) return;
    if (!usuario?.token) {
      setEstado('sem-sessao');
      return;
    }

    let ativo = true;
    setEstado('verificando');
    usuariosAPI
      .getPerfil()
      .then(async (servidor: any) => {
        if (!ativo) return;
        const perfil = servidor?.tipo_perfil;
        const homologacao = servidor?.status_homologacao;
        if (
          perfil !== usuario.tipo_perfil ||
          homologacao !== usuario.status_homologacao ||
          (servidor?.nome && servidor.nome !== usuario.nome)
        ) {
          await setUsuario({
            ...usuario,
            nome: servidor?.nome ?? usuario.nome,
            tipo_perfil: perfil,
            status_homologacao: homologacao,
          });
        }
        if (!chavePerfis.split(',').includes(perfil)) setEstado('perfil');
        else if (perfil !== 'CIDADAO' && homologacao !== 'HOMOLOGADO') setEstado('nao-homologado');
        else setEstado('permitido');
      })
      .catch((e) => {
        if (!ativo) return;
        if (statusDoErro(e) === 401) {
          setEstado('sem-sessao');
          return;
        }
        setErro(mensagemDaApi(e, 'Não foi possível confirmar seu acesso.'));
        setEstado('erro');
      });

    return () => {
      ativo = false;
    };
    // usuario muda quando o próprio hook o sincroniza; basta reagir a id/token.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregando, usuario?.id, usuario?.token, chavePerfis]);

  return { estado, erro, usuario };
}
