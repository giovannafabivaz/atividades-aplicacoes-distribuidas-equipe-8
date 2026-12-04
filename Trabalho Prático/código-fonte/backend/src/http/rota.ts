/**
 * Definição declarativa de rota e o adaptador que a transforma num handler Express:
 * autenticação/perfil, validação do corpo JSON, execução do serviço, status de sucesso,
 * tradução de erros do banco (409) e mensagem de erro 500 específica da rota.
 */
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { autenticar } from "../services/autenticacao";
import type { Contexto } from "../services/contexto";
import { idPositivo } from "../services/valores";
import { ApiError, DatabaseError, type Entrada, type Perfil, type Usuario } from "./tipos";

export type Metodo = "get" | "post" | "put" | "patch" | "delete";

export interface Rota {
  metodo: Metodo;
  /** Caminho Express, ex.: "/api/agendamentos/:id/status". */
  caminho: string;
  /**
   * undefined = rota pública; [] = qualquer usuário autenticado;
   * lista = perfis permitidos (GESTOR e ADMINISTRADOR também precisam estar HOMOLOGADO).
   */
  perfis?: Perfil[];
  /** Status HTTP de sucesso (padrão 200; 204 responde sem corpo). */
  status?: number;
  /** Mensagem devolvida em erro inesperado (500). */
  erro: string;
  /** Mensagem 400 quando :id não é um inteiro positivo (validada antes do serviço). */
  idInvalido?: string;
  /** Mensagens 409 por SQLSTATE: 23503 (vínculo/FK) e 23505 (duplicidade). */
  conflitos?: Partial<Record<"23503" | "23505", string>>;
  executar: (ctx: Contexto, entrada: Entrada, usuario: Usuario) => Promise<unknown>;
}

/** Marca colocada pelo parser quando o corpo não é um JSON válido. */
export const CORPO_INVALIDO = Symbol("corpoInvalido");

function normalizarQuery(query: Request["query"]): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(query ?? {})) {
    const primeiro = Array.isArray(valor) ? valor[0] : valor;
    if (typeof primeiro === "string") resultado[chave] = primeiro;
  }
  return resultado;
}

function lerEntrada(req: Request): Entrada {
  const corpo: unknown = req.body;
  if ((req as unknown as Record<symbol, unknown>)[CORPO_INVALIDO] || (corpo !== undefined && (typeof corpo !== "object" || corpo === null || Array.isArray(corpo))))
    throw new ApiError(400, "JSON inválido");
  return {
    body: (corpo as Record<string, unknown> | undefined) ?? {},
    params: { ...(req.params as Record<string, string>) },
    query: normalizarQuery(req.query),
  };
}

export function criarHandler(ctx: Contexto, rota: Rota): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    res.locals.mensagemErro = rota.erro;
    try {
      let usuario = undefined as unknown as Usuario;
      if (rota.perfis) {
        usuario = await autenticar(ctx, req.headers.authorization);
        if (rota.perfis.length > 0) {
          if (!rota.perfis.includes(usuario.perfil as Perfil))
            throw new ApiError(403, "Acesso não permitido para este perfil");
          if (usuario.perfil !== "CIDADAO" && usuario.homologacao !== "HOMOLOGADO")
            throw new ApiError(403, "Usuário ainda não homologado");
        }
      }
      const entrada = lerEntrada(req);
      if (rota.idInvalido && !idPositivo(entrada.params.id)) throw new ApiError(400, rota.idInvalido);
      const resultado = await rota.executar(ctx, entrada, usuario);
      if (rota.status === 204) res.status(204).end();
      else res.status(rota.status ?? 200).json(resultado);
    } catch (erro) {
      if (erro instanceof DatabaseError && erro.code && rota.conflitos) {
        const mensagem = rota.conflitos[erro.code as "23503" | "23505"];
        if (mensagem) return next(new ApiError(409, mensagem));
      }
      next(erro);
    }
  };
}

/** Converte "/api/x/:id/y" em regex para detectar 405 (caminho existe, método não). */
export function padraoDoCaminho(caminho: string): RegExp {
  const corpo = caminho
    .split("/")
    .map((parte) => (parte.startsWith(":") ? "[^/]+" : parte.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
    .join("/");
  return new RegExp(`^${corpo}/?$`);
}
