/** Usuários: cadastro público, próprio perfil e impacto ecológico acumulado do cidadão. */
import type { Rota } from "../http/rota";
import { atualizarPerfil, cadastrar } from "../services/autenticacao";
import { consultarMeuImpacto, consultarMeuUsuario, listarHistoricoImpacto } from "../services/consultas";

export const rotasUsuarios: Rota[] = [
  { metodo: "post", caminho: "/api/usuarios", status: 201, erro: "Erro interno ao cadastrar usuário", executar: (ctx, r) => cadastrar(ctx, r) },
  { metodo: "get", caminho: "/api/usuarios/me", perfis: [], erro: "Erro interno", executar: (ctx, _r, u) => consultarMeuUsuario(ctx, u) },
  { metodo: "patch", caminho: "/api/usuarios/me", perfis: [], erro: "Erro ao atualizar perfil", executar: (ctx, r, u) => atualizarPerfil(ctx, r, u) },
  { metodo: "get", caminho: "/api/usuarios/me/impacto", perfis: ["CIDADAO"], erro: "Erro ao consultar impacto ecológico", executar: (ctx, _r, u) => consultarMeuImpacto(ctx, u) },
  { metodo: "get", caminho: "/api/usuarios/me/impacto/historico", perfis: ["CIDADAO"], erro: "Erro ao listar histórico de impacto", executar: (ctx, _r, u) => listarHistoricoImpacto(ctx, u) },
];
