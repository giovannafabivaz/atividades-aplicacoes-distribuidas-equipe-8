/**
 * Configuração lida de variáveis de ambiente (ou de backend/.env em desenvolvimento).
 * Nenhum valor sensível tem padrão no código.
 */
import dotenv from "dotenv";
import type { PoolConfig } from "pg";

dotenv.config({ quiet: true });

/** Porta HTTP (padrão 3000, a mesma que o front usa em desenvolvimento). */
export function porta(): number {
  return Number(process.env.PORT ?? 3000);
}

/** Cálculo automático de impacto ao concluir uma doação (ligado por padrão). */
export function impactoAutomatico(): boolean {
  return (process.env.IMPACTO_AUTOMATICO_ENABLED ?? "true") === "true";
}

/** Segredo do JWT; ausente = autenticação indisponível (401 na verificação, 500 no login). */
export function segredoJwt(): string | undefined {
  const segredo = process.env.JWT_SECRET;
  return segredo && segredo.trim() !== "" ? segredo : undefined;
}

/**
 * Conexão com o PostgreSQL: DATABASE_URL, se existir; senão DB_HOST, DB_PORT, DB_NAME,
 * DB_USER e DB_PASSWORD. Sem SSL por padrão (PostgreSQL local); DB_SSL=true liga o SSL
 * sem validar a cadeia do certificado, para bancos remotos que o exigem.
 */
export function configuracaoBanco(): PoolConfig {
  const ssl = process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false;
  if (process.env.DATABASE_URL) return { connectionString: process.env.DATABASE_URL, ssl };
  return {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT ?? 5432),
    database: process.env.DB_NAME || "ecolog",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD,
    ssl,
    max: Number(process.env.DB_POOL_MAX ?? 10),
  };
}
