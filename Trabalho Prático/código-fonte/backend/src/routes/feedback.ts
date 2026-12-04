/** Feedback/denúncia do cidadão sobre um ponto de coleta (tabela denuncia). */
import type { Rota } from "../http/rota";
import { criarFeedback, listarMeusFeedbacks } from "../services/consultas";

export const rotasFeedback: Rota[] = [
  { metodo: "post", caminho: "/api/feedback", perfis: ["CIDADAO"], status: 201, erro: "Erro ao enviar feedback", executar: (ctx, r, u) => criarFeedback(ctx, r, u) },
  { metodo: "get", caminho: "/api/feedback/meus", perfis: ["CIDADAO"], erro: "Erro ao consultar feedbacks", executar: (ctx, _r, u) => listarMeusFeedbacks(ctx, u) },
];
