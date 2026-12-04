/**
 * Banco simulado para os testes: responde por chave do catálogo SQL (e, opcionalmente,
 * pelos argumentos exatos), registra as chamadas e executa transações sem PostgreSQL.
 * O stub mais recente prevalece, como no Mockito usado pelos testes Java.
 */
import { isDeepStrictEqual } from "node:util";
import type { Repositorio } from "../../src/db/repositorio";
import { sqlDoCatalogo } from "../../src/db/repositorio";
import type { Registro } from "../../src/http/tipos";

type Resposta = Registro[] | ((args: unknown[]) => Registro[]);

interface Stub {
  chave: string;
  args?: unknown[];
  resposta: Resposta;
}

export interface Chamada {
  chave: string;
  args: unknown[];
}

export class BancoSimulado implements Repositorio {
  private stubs: Stub[] = [];
  readonly chamadas: Chamada[] = [];
  transacoes = 0;

  /** Responde a chave apenas quando os argumentos forem exatamente estes. */
  quando(chave: string, ...args: unknown[]): { retorna: (resposta: Resposta) => void } {
    sqlDoCatalogo(chave); // falha cedo se a chave não existir no catálogo
    return { retorna: (resposta) => void this.stubs.push({ chave, args, resposta }) };
  }

  /** Responde a chave para quaisquer argumentos. */
  quandoQualquer(chave: string): { retorna: (resposta: Resposta) => void } {
    sqlDoCatalogo(chave);
    return { retorna: (resposta) => void this.stubs.push({ chave, resposta }) };
  }

  async query(chave: string, ...args: unknown[]): Promise<Registro[]> {
    sqlDoCatalogo(chave);
    this.chamadas.push({ chave, args });
    for (let i = this.stubs.length - 1; i >= 0; i--) {
      const stub = this.stubs[i]!;
      if (stub.chave !== chave) continue;
      if (stub.args && !isDeepStrictEqual(stub.args, args)) continue;
      return typeof stub.resposta === "function" ? stub.resposta(args) : stub.resposta;
    }
    return [];
  }

  async updateCount(chave: string, ...args: unknown[]): Promise<number> {
    return (await this.query(chave, ...args)).length;
  }

  async transacao<T>(operacao: () => Promise<T>): Promise<T> {
    this.transacoes++;
    return operacao();
  }

  /** Chamadas feitas a uma chave. */
  chamadasDe(chave: string): unknown[][] {
    return this.chamadas.filter((c) => c.chave === chave).map((c) => c.args);
  }

  /** Verdadeiro se a chave foi chamada exatamente com estes argumentos. */
  chamou(chave: string, ...args: unknown[]): boolean {
    return this.chamadasDe(chave).some((a) => isDeepStrictEqual(a, args));
  }
}
