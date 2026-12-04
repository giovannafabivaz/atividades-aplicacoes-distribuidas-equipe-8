/** Tipos compartilhados entre rotas, serviços e repositório. */

/** Linha devolvida pelo banco, já convertida para o formato JSON do contrato. */
export type Registro = Record<string, unknown>;

/** Perfis de acesso existentes na tabela usuario. */
export type Perfil = "CIDADAO" | "GESTOR" | "ADMINISTRADOR";

/** Usuário autenticado, carregado do banco a cada requisição (o token só carrega o id). */
export interface Usuario {
  id: number;
  nome: string;
  perfil: string;
  homologacao: string;
  dados: Registro;
}

/** Entrada normalizada de uma requisição: corpo JSON, parâmetros de rota e query string. */
export interface Entrada {
  body: Record<string, unknown>;
  params: Record<string, string>;
  query: Record<string, string>;
}

/** Erro de negócio com status HTTP; vira { "erro": mensagem, ...extras } na resposta. */
export class ApiError extends Error {
  readonly status: number;
  readonly extras: Record<string, unknown>;

  constructor(status: number, mensagem: string, extras: Record<string, unknown> = {}) {
    super(mensagem);
    this.name = "ApiError";
    this.status = status;
    this.extras = extras;
  }

  payload(): Record<string, unknown> {
    return { erro: this.message, ...this.extras };
  }
}

/** Falha vinda do PostgreSQL, preservando o SQLSTATE (ex.: 23503, 23505). */
export class DatabaseError extends Error {
  readonly code: string | undefined;

  constructor(causa: unknown) {
    super("Falha no banco de dados");
    this.name = "DatabaseError";
    this.code =
      typeof causa === "object" && causa !== null && "code" in causa
        ? String((causa as { code: unknown }).code)
        : undefined;
    this.cause = causa;
  }
}
