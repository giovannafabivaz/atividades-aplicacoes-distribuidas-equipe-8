/** Conteúdo educativo (leitura pública). */
import type { Rota } from "../http/rota";
import { buscarConteudo, listarConteudos } from "../services/consultas";

export const rotasConteudos: Rota[] = [
  { metodo: "get", caminho: "/api/conteudos", erro: "Erro ao consultar conteúdos educativos", executar: (ctx, r) => listarConteudos(ctx, r) },
  { metodo: "get", caminho: "/api/conteudos/:id", erro: "Erro ao buscar conteúdo educativo", executar: (ctx, r) => buscarConteudo(ctx, r) },
];
