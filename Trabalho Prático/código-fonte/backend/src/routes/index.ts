/** Todas as rotas da API, na ordem em que são registradas. */
import type { Rota } from "../http/rota";
import { rotasAdmin } from "./admin";
import { rotasAgendamentos } from "./agendamentos";
import { rotasAuth } from "./auth";
import { rotasConteudos } from "./conteudos";
import { rotasDashboard } from "./dashboard";
import { rotasFeedback } from "./feedback";
import { rotasGestor } from "./gestor";
import { rotasImpacto } from "./impacto";
import { rotasPontos } from "./pontos";
import { rotasUsuarios } from "./usuarios";

export const rotas: Rota[] = [
  ...rotasAuth,
  ...rotasUsuarios,
  ...rotasPontos,
  ...rotasAgendamentos,
  ...rotasConteudos,
  ...rotasDashboard,
  ...rotasFeedback,
  ...rotasImpacto,
  ...rotasGestor,
  ...rotasAdmin,
];
