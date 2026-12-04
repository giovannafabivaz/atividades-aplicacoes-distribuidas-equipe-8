import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '../services/api';
import { mensagemDaApi } from '../services/erros';
import { IMPACTO_VAZIO, ImpactoCidadao, normalizarImpacto } from '../constants/impacto';

/**
 * Fonte única dos indicadores do cidadão (D9): GET /api/usuarios/me/impacto.
 * Início e Perfil usam este hook; não há valores locais de reserva.
 */
export function useImpactoCidadao() {
  const [impacto, setImpacto] = useState<ImpactoCidadao>(IMPACTO_VAZIO);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const resposta = await api.get('/usuarios/me/impacto');
      setImpacto(normalizarImpacto(resposta.data));
    } catch (e) {
      setErro(mensagemDaApi(e, 'Não foi possível carregar seus indicadores.'));
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void recarregar();
    }, [recarregar])
  );

  return { impacto, carregando, erro, recarregar };
}
