/** Denúncias/feedback do cidadão sobre um ponto de coleta (tabela denuncia). */
import type { Rota } from "../http/rota";
import { criarFeedback, listarMeusFeedbacks } from "../services/consultas";

export const rotasDenuncias: Rota[] = [
  { metodo: "get", caminho: "/api/denuncias", perfis: ["CIDADAO"], erro: "Erro ao consultar denúncias", executar: (ctx, _r, u) => listarMeusFeedbacks(ctx, u) },
  { metodo: "post", caminho: "/api/denuncias", perfis: ["CIDADAO"], status: 201, erro: "Erro ao enviar denúncia", executar: (ctx, r, u) => criarFeedback(ctx, r, u) },
];
