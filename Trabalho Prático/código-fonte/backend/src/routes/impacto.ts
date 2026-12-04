/** Impacto ecológico acumulado do cidadão. */
import type { Rota } from "../http/rota";
import { consultarMeuImpacto, listarHistoricoImpacto } from "../services/consultas";

export const rotasImpacto: Rota[] = [
  { metodo: "get", caminho: "/api/impacto/meu", perfis: ["CIDADAO"], erro: "Erro ao consultar impacto ecológico", executar: (ctx, _r, u) => consultarMeuImpacto(ctx, u) },
  { metodo: "get", caminho: "/api/impacto/historico", perfis: ["CIDADAO"], erro: "Erro ao listar histórico de impacto", executar: (ctx, _r, u) => listarHistoricoImpacto(ctx, u) },
];
