/** Conteúdo educativo: leitura pública; cadastro, edição e exclusão pelo administrador. */
import type { Rota } from "../http/rota";
import { atualizarConteudo, criarConteudo, excluirConteudo } from "../services/conteudos";
import { buscarConteudo, listarConteudos } from "../services/consultas";

const ID = "ID do conteúdo inválido.";

export const rotasConteudos: Rota[] = [
  { metodo: "get", caminho: "/api/conteudos", erro: "Erro ao consultar conteúdos educativos", executar: (ctx, r) => listarConteudos(ctx, r) },
  { metodo: "get", caminho: "/api/conteudos/:id", idInvalido: ID, erro: "Erro ao buscar conteúdo educativo", executar: (ctx, r) => buscarConteudo(ctx, r) },
  { metodo: "post", caminho: "/api/conteudos", perfis: ["ADMINISTRADOR"], status: 201, erro: "Erro ao cadastrar conteúdo educativo", executar: (ctx, r) => criarConteudo(ctx, r) },
  { metodo: "put", caminho: "/api/conteudos/:id", perfis: ["ADMINISTRADOR"], idInvalido: ID, erro: "Erro ao atualizar conteúdo educativo", executar: (ctx, r) => atualizarConteudo(ctx, r) },
  { metodo: "delete", caminho: "/api/conteudos/:id", perfis: ["ADMINISTRADOR"], status: 204, idInvalido: ID, erro: "Erro ao excluir conteúdo educativo", executar: (ctx, r) => excluirConteudo(ctx, r) },
];
