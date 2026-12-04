/** Autenticação: POST /api/auth/login devolve { mensagem, token, usuario }. */
import type { Rota } from "../http/rota";
import { login } from "../services/autenticacao";

export const rotasAuth: Rota[] = [
  { metodo: "post", caminho: "/api/auth/login", erro: "Erro interno ao realizar login", executar: (ctx, r) => login(ctx, r) },
];
