/** Área do administrador: homologação, usuários, pontos, catálogos e histórico. */
import type { Rota } from "../http/rota";
import type { Perfil } from "../http/tipos";
import * as adm from "../services/administracao";
import * as consulta from "../services/consultas";
import { salvarPonto } from "../services/pontos";

const ADMIN: Perfil[] = ["ADMINISTRADOR"];

export const rotasAdmin: Rota[] = [
  { metodo: "get", caminho: "/api/admin/historico", perfis: ADMIN, erro: "Não foi possível consultar o histórico de atividades.", executar: (ctx, r) => consulta.listarHistorico(ctx, r) },
  { metodo: "get", caminho: "/api/admin/pendentes", perfis: ADMIN, erro: "Erro ao listar pendentes", executar: (ctx) => consulta.listarPendentes(ctx) },
  { metodo: "get", caminho: "/api/admin/pontos", perfis: ADMIN, erro: "Erro ao consultar pontos administrativos", executar: (ctx) => consulta.listarTodosPontos(ctx) },
  { metodo: "get", caminho: "/api/admin/gestores", perfis: ADMIN, erro: "Erro ao consultar gestores homologados.", executar: (ctx) => consulta.listarGestoresHomologados(ctx) },
  { metodo: "get", caminho: "/api/admin/usuarios", perfis: ADMIN, erro: "Erro ao buscar usuários.", executar: (ctx, r) => consulta.listarTodosUsuarios(ctx, r) },
  {
    metodo: "patch", caminho: "/api/admin/usuarios/:id", perfis: ADMIN, erro: "Não foi possível atualizar o usuário.",
    idInvalido: "ID do usuário inválido.", conflitos: { "23505": "Este e-mail já está cadastrado por outro usuário." },
    executar: (ctx, r, u) => adm.editarUsuario(ctx, r, u),
  },
  {
    metodo: "delete", caminho: "/api/admin/usuarios/:id", perfis: ADMIN, erro: "Não foi possível excluir o usuário.",
    idInvalido: "ID do usuário inválido.", conflitos: { "23503": "Não é possível excluir este usuário porque ele possui registros vinculados." },
    executar: (ctx, r, u) => adm.excluirUsuario(ctx, r, u),
  },
  { metodo: "post", caminho: "/api/admin/pontos", perfis: ADMIN, status: 201, erro: "Erro ao cadastrar ponto de coleta.", executar: (ctx, r, u) => salvarPonto(ctx, r, u, "admin", false) },
  { metodo: "patch", caminho: "/api/admin/pontos/:id", perfis: ADMIN, erro: "Erro ao atualizar ponto de coleta.", executar: (ctx, r, u) => salvarPonto(ctx, r, u, "admin", true) },
  {
    metodo: "delete", caminho: "/api/admin/pontos/:id", perfis: ADMIN, erro: "Erro ao excluir ponto de coleta.",
    idInvalido: "ID do ponto de coleta inválido.", conflitos: { "23503": "Este ponto possui registros vinculados e não pode ser excluído." },
    executar: (ctx, r, u) => adm.excluirPonto(ctx, r, u),
  },
  { metodo: "patch", caminho: "/api/admin/usuarios/:id/homologacao", perfis: ADMIN, erro: "Erro ao homologar usuário", idInvalido: "Dados inválidos", executar: (ctx, r, u) => adm.homologar(ctx, r, u, "homologarUsuario") },
  { metodo: "patch", caminho: "/api/admin/pontos/:id/homologacao", perfis: ADMIN, erro: "Erro ao homologar ponto", idInvalido: "Dados inválidos", executar: (ctx, r, u) => adm.homologar(ctx, r, u, "homologarPonto") },
  { metodo: "patch", caminho: "/api/admin/usuarios/:id/reverter-rejeicao", perfis: ADMIN, erro: "Erro ao reverter rejeição do usuário.", idInvalido: "ID do usuário inválido.", executar: (ctx, r, u) => adm.homologar(ctx, r, u, "reverterRejeicaoUsuario") },

  { metodo: "get", caminho: "/api/admin/tipos-entidade", perfis: ADMIN, erro: "Erro ao buscar tipos de entidade.", executar: (ctx) => consulta.listarTiposEntidade(ctx) },
  {
    metodo: "post", caminho: "/api/admin/tipos-entidade", perfis: ADMIN, status: 201, erro: "Erro ao cadastrar tipo de entidade.",
    conflitos: { "23505": "Esse tipo de entidade já está cadastrado." },
    executar: (ctx, r, u) => adm.alterarCatalogo(ctx, r, u, "criar", "TipoEntidade"),
  },
  {
    metodo: "patch", caminho: "/api/admin/tipos-entidade/:id", perfis: ADMIN, erro: "Erro ao atualizar tipo de entidade.",
    idInvalido: "ID do tipo de entidade inválido.", conflitos: { "23505": "Já existe outro tipo de entidade com esse nome." },
    executar: (ctx, r, u) => adm.alterarCatalogo(ctx, r, u, "editar", "TipoEntidade"),
  },
  {
    metodo: "delete", caminho: "/api/admin/tipos-entidade/:id", perfis: ADMIN, erro: "Erro ao excluir tipo de entidade.",
    idInvalido: "ID do tipo de entidade inválido.", conflitos: { "23503": "Este tipo de entidade possui vínculos e não pode ser excluído." },
    executar: (ctx, r, u) => adm.alterarCatalogo(ctx, r, u, "excluir", "TipoEntidade"),
  },
  { metodo: "get", caminho: "/api/admin/materiais", perfis: ADMIN, erro: "Erro ao buscar materiais.", executar: (ctx) => consulta.listarMateriais(ctx) },
  {
    metodo: "post", caminho: "/api/admin/materiais", perfis: ADMIN, status: 201, erro: "Erro ao cadastrar material.",
    conflitos: { "23505": "Esse material já está cadastrado." },
    executar: (ctx, r, u) => adm.alterarCatalogo(ctx, r, u, "criar", "Material"),
  },
  {
    metodo: "patch", caminho: "/api/admin/materiais/:id", perfis: ADMIN, erro: "Erro ao atualizar material.",
    idInvalido: "ID do material inválido.", conflitos: { "23505": "Já existe outro material com esse nome." },
    executar: (ctx, r, u) => adm.alterarCatalogo(ctx, r, u, "editar", "Material"),
  },
  {
    metodo: "delete", caminho: "/api/admin/materiais/:id", perfis: ADMIN, erro: "Erro ao excluir material.",
    idInvalido: "ID do material inválido.", conflitos: { "23503": "Este material possui vínculos e não pode ser excluído." },
    executar: (ctx, r, u) => adm.alterarCatalogo(ctx, r, u, "excluir", "Material"),
  },
];
