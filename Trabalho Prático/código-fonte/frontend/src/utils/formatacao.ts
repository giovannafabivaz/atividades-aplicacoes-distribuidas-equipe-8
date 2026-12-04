// Textos e datas padronizados para todas as telas.

const ROTULOS_STATUS: Record<string, string> = {
  PENDENTE: 'PENDENTE',
  APROVADO: 'APROVADO',
  CONCLUIDO: 'CONCLUÍDO',
  CANCELADO: 'CANCELADO',
  REAGENDAMENTO_SUGERIDO: 'REAGENDAMENTO SUGERIDO',
  HOMOLOGADO: 'HOMOLOGADO',
  REJEITADO: 'REJEITADO',
};

/** Rótulo de status em português, com acentos (ex.: CONCLUIDO → CONCLUÍDO). */
export function rotuloStatus(status?: string | null): string {
  if (!status) return 'NÃO INFORMADO';
  return ROTULOS_STATUS[status] ?? status.replace(/_/g, ' ');
}

/**
 * Data e hora no fuso de Brasília / São Paulo, sem o ano: "04/12 às 09:30".
 * Valores inválidos são devolvidos como vieram.
 */
export function formatarDataHora(valor?: string | null): string {
  if (!valor) return 'Data não informada';

  const limpo = String(valor).trim();
  const possuiFuso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(limpo);
  const isoNormalizado = possuiFuso
    ? limpo
    : `${limpo.replace(' ', 'T')}Z`;

  const data = new Date(isoNormalizado);
  if (Number.isNaN(data.getTime())) return String(valor);

  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(data);

  const get = (tipo: string) =>
    partes.find((p) => p.type === tipo)?.value ?? '';

  return `${get('day')}/${get('month')} às ${get('hour')}:${get('minute')}`;
}