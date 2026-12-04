/** Pontos de coleta públicos (o cadastro fica em /gestor/pontos e /admin/pontos) e catálogo de materiais com fatores de impacto. */
import type { Rota } from "../http/rota";
import { consultarMapa, listarMateriaisImpacto, listarPontos } from "../services/consultas";

export const rotasPontos: Rota[] = [
  { metodo: "get", caminho: "/api/pontos", erro: "Erro ao consultar pontos de coleta", executar: (ctx, r) => listarPontos(ctx, r) },
  { metodo: "get", caminho: "/api/pontos/:id/mapa", erro: "Erro ao consultar mapa do ponto de coleta", executar: (ctx, r) => consultarMapa(ctx, r) },
  { metodo: "get", caminho: "/api/materiais", perfis: [], erro: "Erro ao listar materiais", executar: (ctx) => listarMateriaisImpacto(ctx) },
];
