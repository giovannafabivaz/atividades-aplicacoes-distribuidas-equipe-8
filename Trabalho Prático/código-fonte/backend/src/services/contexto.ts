/** Dependências injetadas nos serviços (permite trocar o banco e o JWT nos testes). */
import type { Repositorio } from "../db/repositorio";
import type { ServicoJwt } from "../security/jwt";

export interface Contexto {
  db: Repositorio;
  jwt: ServicoJwt;
  /** Liga o cálculo automático de impacto ao concluir doações. */
  impactoAutomatico: boolean;
}
