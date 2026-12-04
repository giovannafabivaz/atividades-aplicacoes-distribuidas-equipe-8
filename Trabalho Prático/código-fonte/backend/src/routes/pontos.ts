/** Pontos de coleta públicos e catálogo de materiais com fatores de impacto. */
import type { Rota } from "../http/rota";
import { consultarMapa, listarMateriaisImpacto, listarPontos } from "../services/consultas";
import { cadastrarPontoPublico } from "../services/pontos";

export const rotasPontos: Rota[] = [
  { metodo: "get", caminho: "/api/pontos", erro: "Erro ao consultar pontos de coleta", executar: (ctx, r) => listarPontos(ctx, r) },
  { metodo: "get", caminho: "/api/pontos/:id/mapa", erro: "Erro ao consultar mapa do ponto de coleta", executar: (ctx, r) => consultarMapa(ctx, r) },
  { metodo: "post", caminho: "/api/pontos", perfis: ["GESTOR"], status: 201, erro: "Erro ao cadastrar ponto de coleta", executar: (ctx, r, u) => cadastrarPontoPublico(ctx, r, u) },
  { metodo: "get", caminho: "/api/materiais", perfis: [], erro: "Erro ao listar materiais", executar: (ctx) => listarMateriaisImpacto(ctx) },
];
