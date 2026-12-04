/** Indicadores gerais para o administrador. */
import type { Rota } from "../http/rota";
import { dashboardAgendamentos, dashboardGeral } from "../services/consultas";

export const rotasDashboard: Rota[] = [
  { metodo: "get", caminho: "/api/dashboard/geral", perfis: ["ADMINISTRADOR"], erro: "Erro ao consultar dashboard", executar: (ctx) => dashboardGeral(ctx) },
  { metodo: "get", caminho: "/api/dashboard/agendamentos", perfis: ["ADMINISTRADOR"], erro: "Erro ao consultar agendamentos", executar: (ctx) => dashboardAgendamentos(ctx) },
];
