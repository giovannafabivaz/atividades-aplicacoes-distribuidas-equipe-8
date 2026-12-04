/**
 * Aplicação de teste: Express real com rotas e serviços reais, banco simulado e JWT falso
 * (o token "tok-{id}" autentica o usuário {id}). Não precisa de PostgreSQL nem de JWT_SECRET.
 */
import type { Express } from "express";
import { criarApp } from "../../src/app";
import { ApiError, type Registro } from "../../src/http/tipos";
import type { ServicoJwt } from "../../src/security/jwt";
import { BancoSimulado } from "./bancoSimulado";

export const CIDADAO = 10;
export const GESTOR = 20;
export const ADMIN = 30;
export const GESTOR_PENDENTE = 40;

const jwtFalso: ServicoJwt = {
  emitir: (id) => `tok-${id}`,
  verificar: (token) => {
    const m = /^tok-(\d+)$/.exec(token);
    if (!m) throw new ApiError(401, "Token inválido ou expirado");
    return Number(m[1]);
  },
};

export function bearer(id: number): string {
  return `Bearer tok-${id}`;
}

function usuario(db: BancoSimulado, id: number, nome: string, perfil: string, homologacao: string): void {
  const linha: Registro = {
    id,
    nome,
    email: `u${id}@teste.com`,
    tipo_perfil: perfil,
    status_homologacao: homologacao,
  };
  db.quando("usuarios.buscarPorId", id).retorna([linha]);
  db.quando("auditoria.buscarResponsavel", id).retorna([linha]);
  db.quando("agendamentos.atualizarStatusAgendamentoUsuarioResultado", id).retorna([linha]);
}

export function criarAmbiente(opcoes: { impactoAutomatico?: boolean } = {}): { app: Express; db: BancoSimulado } {
  const db = new BancoSimulado();
  usuario(db, CIDADAO, "Cidadã Teste", "CIDADAO", "HOMOLOGADO");
  usuario(db, GESTOR, "Gestor Teste", "GESTOR", "HOMOLOGADO");
  usuario(db, ADMIN, "Admin Teste", "ADMINISTRADOR", "HOMOLOGADO");
  usuario(db, GESTOR_PENDENTE, "Gestor Pendente", "GESTOR", "PENDENTE");
  const app = criarApp({ db, jwt: jwtFalso, impactoAutomatico: opcoes.impactoAutomatico ?? true });
  return { app, db };
}

/** Data futura em ISO sem milissegundos (mesmo formato que o servidor devolve). */
export function diasAFrente(dias: number): string {
  const d = new Date(Date.now() + dias * 86_400_000);
  d.setUTCMilliseconds(0);
  return d.toISOString().replace(".000Z", "Z");
}
