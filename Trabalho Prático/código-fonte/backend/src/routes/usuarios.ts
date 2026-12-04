/** Usuários: cadastro público e consulta/edição do próprio perfil. */
import type { Rota } from "../http/rota";
import { atualizarPerfil, cadastrar } from "../services/autenticacao";
import { consultarMeuUsuario } from "../services/consultas";

export const rotasUsuarios: Rota[] = [
  { metodo: "post", caminho: "/api/usuarios", status: 201, erro: "Erro interno ao cadastrar usuário", executar: (ctx, r) => cadastrar(ctx, r) },
  { metodo: "get", caminho: "/api/usuarios/me", perfis: [], erro: "Erro interno", executar: (ctx, _r, u) => consultarMeuUsuario(ctx, u) },
  { metodo: "patch", caminho: "/api/usuarios/me", perfis: [], erro: "Erro ao atualizar perfil", executar: (ctx, r, u) => atualizarPerfil(ctx, r, u) },
];
