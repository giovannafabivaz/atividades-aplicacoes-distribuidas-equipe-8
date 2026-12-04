/** Área do gestor: seus pontos de coleta e catálogos para o formulário. */
import type { Rota } from "../http/rota";
import { listarMateriaisGestor, listarMeusPontos, listarTiposEntidadeGestor } from "../services/consultas";
import { alterarAtivo, salvarPonto } from "../services/pontos";

export const rotasGestor: Rota[] = [
  { metodo: "get", caminho: "/api/gestor/pontos", perfis: ["GESTOR"], erro: "Erro ao consultar seus pontos de coleta.", executar: (ctx, _r, u) => listarMeusPontos(ctx, u) },
  { metodo: "post", caminho: "/api/gestor/pontos", perfis: ["GESTOR"], status: 201, erro: "Erro ao cadastrar ponto de coleta.", executar: (ctx, r, u) => salvarPonto(ctx, r, u, "gestor", false) },
  { metodo: "patch", caminho: "/api/gestor/pontos/:id", perfis: ["GESTOR"], erro: "Erro ao atualizar ponto de coleta.", executar: (ctx, r, u) => salvarPonto(ctx, r, u, "gestor", true) },
  { metodo: "patch", caminho: "/api/gestor/pontos/:id/ativo", perfis: ["GESTOR"], erro: "Não foi possível alterar a disponibilidade do ponto.", executar: (ctx, r, u) => alterarAtivo(ctx, r, u) },
  { metodo: "get", caminho: "/api/gestor/tipos-entidade", perfis: ["GESTOR"], erro: "Não foi possível carregar os tipos de entidade.", executar: (ctx) => listarTiposEntidadeGestor(ctx) },
  { metodo: "get", caminho: "/api/gestor/materiais", perfis: ["GESTOR"], erro: "Não foi possível carregar os materiais.", executar: (ctx) => listarMateriaisGestor(ctx) },
];
