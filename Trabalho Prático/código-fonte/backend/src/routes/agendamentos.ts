/**
 * Agendamentos de entrega/recolhimento. A coleção é filtrada pelo perfil autenticado
 * (cidadão: os seus; gestor: os dos seus pontos; admin: todos, com ?pagina opcional).
 * Recusa, cancelamento e aprovação passam todos por PATCH /status; a proposta de nova
 * data é um sub-recurso (propostas).
 */
import type { Rota } from "../http/rota";
import type { Perfil } from "../http/tipos";
import * as ag from "../services/agendamentos";

const TODOS: Perfil[] = ["CIDADAO", "GESTOR", "ADMINISTRADOR"];
const ID = "ID de agendamento inválido.";

export const rotasAgendamentos: Rota[] = [
  { metodo: "get", caminho: "/api/agendamentos", perfis: TODOS, erro: "Erro ao listar agendamentos", executar: (ctx, r, u) => ag.listarMeus(ctx, r, u) },
  { metodo: "post", caminho: "/api/agendamentos", perfis: ["CIDADAO"], status: 201, erro: "Erro ao criar agendamento", executar: (ctx, r, u) => ag.criar(ctx, r, u) },
  { metodo: "put", caminho: "/api/agendamentos/:id", perfis: ["CIDADAO"], erro: "Erro ao editar agendamento.", executar: (ctx, r, u) => ag.editar(ctx, r, u) },
  { metodo: "delete", caminho: "/api/agendamentos/:id", perfis: ["CIDADAO"], status: 204, erro: "Erro ao excluir agendamento.", executar: (ctx, r, u) => ag.excluir(ctx, r, u) },
  { metodo: "patch", caminho: "/api/agendamentos/:id/status", perfis: TODOS, idInvalido: ID, erro: "Erro ao atualizar agendamento", executar: (ctx, r, u) => ag.alterarStatus(ctx, r, u) },
  { metodo: "post", caminho: "/api/agendamentos/:id/propostas", perfis: ["GESTOR", "ADMINISTRADOR"], status: 201, idInvalido: ID, erro: "Erro ao propor nova data", executar: (ctx, r, u) => ag.sugerir(ctx, r, u) },
  { metodo: "patch", caminho: "/api/agendamentos/:id/propostas/atual", perfis: ["CIDADAO"], idInvalido: ID, erro: "Erro ao responder à proposta de nova data", executar: (ctx, r, u) => ag.responderProposta(ctx, r, u) },
];
