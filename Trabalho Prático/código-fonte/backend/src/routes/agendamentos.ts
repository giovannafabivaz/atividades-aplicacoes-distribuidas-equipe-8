/** Agendamentos de entrega/recolhimento e o fluxo de recusa e sugestão de nova data. */
import type { Rota } from "../http/rota";
import * as ag from "../services/agendamentos";

export const rotasAgendamentos: Rota[] = [
  { metodo: "post", caminho: "/api/agendamentos", perfis: ["CIDADAO"], status: 201, erro: "Erro ao criar agendamento", executar: (ctx, r, u) => ag.criar(ctx, r, u) },
  { metodo: "get", caminho: "/api/agendamentos/meus", perfis: ["CIDADAO", "GESTOR", "ADMINISTRADOR"], erro: "Erro ao listar agendamentos", executar: (ctx, r, u) => ag.listarMeus(ctx, r, u) },
  { metodo: "put", caminho: "/api/agendamentos/:id", perfis: ["CIDADAO"], erro: "Erro ao editar agendamento.", executar: (ctx, r, u) => ag.editar(ctx, r, u) },
  { metodo: "patch", caminho: "/api/agendamentos/:id/cancelar", perfis: ["CIDADAO"], erro: "Erro ao cancelar agendamento", executar: (ctx, r, u) => ag.cancelar(ctx, r, u) },
  { metodo: "delete", caminho: "/api/agendamentos/:id", perfis: ["CIDADAO"], erro: "Erro ao excluir agendamento.", executar: (ctx, r, u) => ag.excluir(ctx, r, u) },
  { metodo: "patch", caminho: "/api/agendamentos/:id/status", perfis: ["GESTOR", "ADMINISTRADOR"], erro: "Erro ao atualizar agendamento", executar: (ctx, r, u) => ag.atualizarStatus(ctx, r, u) },
  { metodo: "patch", caminho: "/api/agendamentos/:id/recusar", perfis: ["GESTOR", "ADMINISTRADOR"], erro: "Erro ao recusar agendamento", executar: (ctx, r, u) => ag.recusar(ctx, r, u) },
  { metodo: "post", caminho: "/api/agendamentos/:id/sugerir-reagendamento", perfis: ["GESTOR", "ADMINISTRADOR"], erro: "Erro ao sugerir nova data", executar: (ctx, r, u) => ag.sugerir(ctx, r, u) },
  { metodo: "patch", caminho: "/api/agendamentos/:id/sugestao/aceitar", perfis: ["CIDADAO"], erro: "Erro ao aceitar a nova data", executar: (ctx, r, u) => ag.responderSugestao(ctx, r, u, true) },
  { metodo: "patch", caminho: "/api/agendamentos/:id/sugestao/recusar", perfis: ["CIDADAO"], erro: "Erro ao recusar a nova data", executar: (ctx, r, u) => ag.responderSugestao(ctx, r, u, false) },
];
