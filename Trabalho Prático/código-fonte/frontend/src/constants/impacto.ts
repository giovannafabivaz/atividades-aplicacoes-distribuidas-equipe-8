// Regras de impacto compartilhadas pelas telas. A fonte dos FATORES é sempre a API
// (fatores do material do agendamento ou GET /api/materiais), igual ao cálculo do servidor
// em ImpactoCalculoService. Aqui ficam apenas a regra de pontos e o cálculo da prévia.

/** Pontos EcoLog por kg concluído. Manter igual a ImpactoCalculoService.PONTOS_POR_KG. */
export const PONTOS_POR_KG = 15;

export type FatoresMaterial = {
  agua_l_por_kg?: number | string | null;
  co2_kg_por_kg?: number | string | null;
  energia_kwh_por_kg?: number | string | null;
};

function fator(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null;
  const n = Number(valor);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Prévia do impacto de uma pesagem; null quando o material não tem o fator cadastrado. */
export function calcularPrevia(pesoKg: number, fatores?: FatoresMaterial | null) {
  const peso = Number.isFinite(pesoKg) && pesoKg > 0 ? pesoKg : 0;
  const agua = fator(fatores?.agua_l_por_kg);
  const co2 = fator(fatores?.co2_kg_por_kg);
  const energia = fator(fatores?.energia_kwh_por_kg);
  return {
    aguaL: peso && agua !== null ? Math.round(peso * agua * 100) / 100 : null,
    co2Kg: peso && co2 !== null ? Math.round(peso * co2 * 1000) / 1000 : null,
    energiaKwh: peso && energia !== null ? Math.round(peso * energia * 1000) / 1000 : null,
    pontos: Math.floor(peso * PONTOS_POR_KG),
  };
}

/** Indicadores do cidadão, no formato devolvido por GET /api/usuarios/me/impacto. */
export type ImpactoCidadao = {
  coletas: number;
  totalKg: number;
  pontos: number;
  aguaL: number;
  co2Kg: number;
  energiaKwh: number;
};

export const IMPACTO_VAZIO: ImpactoCidadao = {
  coletas: 0,
  totalKg: 0,
  pontos: 0,
  aguaL: 0,
  co2Kg: 0,
  energiaKwh: 0,
};

/** Converte a resposta de /usuarios/me/impacto ({ impacto: {...} }) para números. */
export function normalizarImpacto(resposta: any): ImpactoCidadao {
  const d = resposta?.impacto ?? resposta ?? {};
  const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  return {
    coletas: n(d.coletas),
    totalKg: n(d.total_kg),
    pontos: n(d.pontos),
    aguaL: n(d.agua_preservada_l),
    co2Kg: n(d.co2_evitado_kg),
    energiaKwh: n(d.energia_economizada_kwh),
  };
}

/** Nível do cidadão pela pontuação (regra única para Início e Perfil). */
export function nivelPorPontos(pontos: number) {
  if (pontos >= 1000) return { nivel: 'Nível Ouro', proximo: null as string | null, meta: 1000 };
  if (pontos >= 300) return { nivel: 'Nível Prata', proximo: 'Nível Ouro', meta: 1000 };
  return { nivel: 'Nível Bronze', proximo: 'Nível Prata', meta: 300 };
}

/** Formata indicadores para cards estreitos: a partir de mil usa "9,9 mil" (AU7). */
export function formatarIndicador(valor: number): string {
  const v = Number.isFinite(valor) ? valor : 0;
  return v >= 1000
    ? v.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
    : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}
