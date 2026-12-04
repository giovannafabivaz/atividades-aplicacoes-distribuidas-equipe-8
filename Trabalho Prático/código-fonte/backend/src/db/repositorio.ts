/**
 * Acesso ao PostgreSQL (Supabase). Todo SQL fica em catalogo.json (o mesmo catálogo usado pelo
 * back-end Java), referenciado por chave, com parâmetros posicionais $1, $2...
 * As transações usam AsyncLocalStorage: dentro de transacao(), toda consulta usa a mesma conexão.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { Pool, types, type PoolClient, type PoolConfig } from "pg";
import catalogo from "./catalogo.json";
import { DatabaseError, type Registro } from "../http/tipos";

/** Contrato usado pelos serviços; nos testes é substituído por um banco simulado. */
export interface Repositorio {
  /** Executa o SQL da chave e devolve as linhas. */
  query(chave: string, ...args: unknown[]): Promise<Registro[]>;
  /** Executa o SQL da chave e devolve a quantidade de linhas afetadas. */
  updateCount(chave: string, ...args: unknown[]): Promise<number>;
  /** Executa a função numa transação (COMMIT no sucesso, ROLLBACK em qualquer erro). */
  transacao<T>(operacao: () => Promise<T>): Promise<T>;
}

const SQL: Record<string, string> = catalogo;

/** Devolve o SQL cadastrado ou falha de forma explícita (erro de programação). */
export function sqlDoCatalogo(chave: string): string {
  const sql = SQL[chave];
  if (!sql) throw new Error(`SQL não cadastrado: ${chave}`);
  return sql;
}

/**
 * Ajusta a conversão de tipos para o mesmo formato JSON do contrato atual:
 * timestamps em ISO-8601 UTC com milissegundos; DATE como "AAAA-MM-DD".
 * int8 e NUMERIC já chegam como string no driver pg (padrão), como no Java.
 */
let tiposConfigurados = false;
function configurarTipos(): void {
  if (tiposConfigurados) return;
  tiposConfigurados = true;
  const TIMESTAMP = 1114; // sem fuso: interpretado no fuso do servidor, como no Java
  const TIMESTAMPTZ = 1184;
  const DATE = 1082;
  for (const oid of [TIMESTAMP, TIMESTAMPTZ]) {
    const padrao = types.getTypeParser(oid) as (valor: string) => Date;
    types.setTypeParser(oid, (valor: string) => padrao(valor).toISOString());
  }
  types.setTypeParser(DATE, (valor: string) => valor);
}

export class PgRepositorio implements Repositorio {
  private readonly pool: Pool;
  private readonly contexto = new AsyncLocalStorage<PoolClient>();

  constructor(config: PoolConfig) {
    configurarTipos();
    this.pool = new Pool(config);
  }

  async query(chave: string, ...args: unknown[]): Promise<Registro[]> {
    return (await this.executar(sqlDoCatalogo(chave), args)).rows;
  }

  async updateCount(chave: string, ...args: unknown[]): Promise<number> {
    return (await this.executar(sqlDoCatalogo(chave), args)).rowCount;
  }

  async transacao<T>(operacao: () => Promise<T>): Promise<T> {
    if (this.contexto.getStore()) return operacao();
    const cliente = await this.pool.connect();
    try {
      await cliente.query("BEGIN");
      const resultado = await this.contexto.run(cliente, operacao);
      await cliente.query("COMMIT");
      return resultado;
    } catch (erro) {
      await cliente.query("ROLLBACK").catch(() => undefined);
      throw erro;
    } finally {
      cliente.release();
    }
  }

  async encerrar(): Promise<void> {
    await this.pool.end();
  }

  private async executar(sql: string, args: unknown[]): Promise<{ rows: Registro[]; rowCount: number }> {
    // O catálogo pode repetir $n; o pg aceita isso nativamente, basta enviar os n primeiros valores.
    const maior = Math.max(0, ...Array.from(sql.matchAll(/\$(\d+)/g), (m) => Number(m[1])));
    const valores = args.slice(0, maior);
    try {
      const executor = this.contexto.getStore() ?? this.pool;
      const resultado = await executor.query<Registro>(sql, valores);
      return { rows: resultado.rows ?? [], rowCount: resultado.rowCount ?? 0 };
    } catch (erro) {
      throw new DatabaseError(erro);
    }
  }
}
