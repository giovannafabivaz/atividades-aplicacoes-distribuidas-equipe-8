/** Operações de leitura (e o envio de feedback), sem regras de transição de estado. */
import { ApiError, type Entrada, type Registro, type Usuario } from "../http/tipos";
import { criarLinksMapa } from "../integration/mapasUrls";
import type { Contexto } from "./contexto";
import { PONTOS_POR_KG } from "./impacto";
import { aparar, envelope, exigir, id, idPositivo, MAX_SAFE_ID, numero, ou, paginacao, primeiro } from "./valores";

/** Valor da query ou null quando ausente/vazio. */
function filtro(valor: string | undefined): string | null {
  return ou(valor, null) as string | null;
}

export function listarPontos(ctx: Contexto, r: Entrada): Promise<Registro[]> {
  return ctx.db.query("pontos.listarPontosResultado", filtro(r.query.busca), filtro(r.query.categoria));
}

export function listarConteudos(ctx: Contexto, r: Entrada): Promise<Registro[]> {
  return ctx.db.query("conteudos.listar", filtro(r.query.categoria));
}

export async function buscarConteudo(ctx: Contexto, r: Entrada): Promise<Registro> {
  return primeiro(await ctx.db.query("conteudos.buscarPorId", id(r.params.id)), "Conteúdo não encontrado");
}

export async function dashboardGeral(ctx: Contexto): Promise<Registro> {
  const [linha] = await ctx.db.query("dashboard.dashboardGeralResultado");
  return linha ?? {};
}

export function dashboardAgendamentos(ctx: Contexto): Promise<Registro[]> {
  return ctx.db.query("dashboard.dashboardAgendamentosResultado");
}

export async function consultarMeuImpacto(ctx: Contexto, u: Usuario): Promise<Registro> {
  return envelope(
    "Impacto ecológico consultado com sucesso",
    "impacto",
    await ctx.db.query("impacto.consultarMeuImpactoResultado", u.id, PONTOS_POR_KG),
  );
}

export function listarHistoricoImpacto(ctx: Contexto, u: Usuario): Promise<Registro[]> {
  return ctx.db.query("impacto.listarHistoricoImpactoResultado", u.id);
}

export function listarMeusPontos(ctx: Contexto, u: Usuario): Promise<Registro[]> {
  return ctx.db.query("gestor.listarMeusPontosResultado", u.id);
}

export function listarTiposEntidadeGestor(ctx: Contexto): Promise<Registro[]> {
  return ctx.db.query("gestor.listarTiposEntidadeGestorResultado");
}

export function listarMateriaisGestor(ctx: Contexto): Promise<Registro[]> {
  return ctx.db.query("gestor.listarMateriaisGestorResultado");
}

/** Materiais com os fatores ambientais (água, CO₂, energia por kg). */
export function listarMateriaisImpacto(ctx: Contexto): Promise<Registro[]> {
  return ctx.db.query("materiais.listarComFatores");
}

export async function listarPendentes(ctx: Contexto): Promise<Registro> {
  return {
    usuarios: await ctx.db.query("admin.listarPendentesUsuarios"),
    pontos: await ctx.db.query("admin.listarPendentesPontos"),
  };
}

export function listarTodosPontos(ctx: Contexto): Promise<Registro[]> {
  return ctx.db.query("admin.listarTodosPontosResultado");
}

export function listarGestoresHomologados(ctx: Contexto): Promise<Registro[]> {
  return ctx.db.query("admin.listarGestoresHomologadosResultado");
}

export function listarTiposEntidade(ctx: Contexto): Promise<Registro[]> {
  return ctx.db.query("adminCategorias.listarTiposEntidadeResultado");
}

export function listarMateriais(ctx: Contexto): Promise<Registro[]> {
  return ctx.db.query("adminCategorias.listarMateriaisResultado");
}

export function listarMeusFeedbacks(ctx: Contexto, u: Usuario): Promise<Registro[]> {
  return ctx.db.query("feedback.listarPorUsuario", u.id);
}

export async function consultarMeuUsuario(ctx: Contexto, u: Usuario): Promise<Registro> {
  return primeiro(await ctx.db.query("usuarios.buscarPerfil", u.id), "Usuário não encontrado");
}

/** Sem ?pagina devolve o array completo (formato antigo); com ?pagina, objeto paginado. */
export async function listarTodosUsuarios(ctx: Contexto, r: Entrada): Promise<Registro[] | Registro> {
  if (!("pagina" in r.query)) return ctx.db.query("admin.listarTodosUsuariosResultado");
  const { pagina, limite } = paginacao(r.query);
  const busca = aparar(r.query.busca);
  const perfil = aparar(r.query.perfil).toUpperCase();
  const status = aparar(r.query.status).toUpperCase();
  exigir(busca.length <= 200, "A pesquisa deve ter no máximo 200 caracteres.");
  exigir(perfil === "" || perfil === "TODOS" || ["CIDADAO", "GESTOR", "ADMINISTRADOR"].includes(perfil), "Perfil inválido.");
  exigir(status === "" || status === "TODOS" || ["PENDENTE", "HOMOLOGADO", "REJEITADO"].includes(status), "Status inválido.");
  const termo = busca === "" ? null : `%${busca}%`;
  const pf = perfil === "" || perfil === "TODOS" ? null : perfil;
  const st = status === "" || status === "TODOS" ? null : status;
  const [contagem] = await ctx.db.query("admin.usuarios.total", termo, busca, pf, st);
  const total = Number(contagem?.total ?? 0);
  const usuarios = await ctx.db.query("admin.usuarios.pagina", termo, busca, pf, st, limite, (pagina - 1) * limite);
  const [resumo] = await ctx.db.query("admin.usuarios.resumo");
  return { usuarios, pagina, limite, total, total_paginas: Math.ceil(total / limite), resumo: resumo ?? {} };
}

export async function criarFeedback(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const motivo = aparar(r.body.motivo);
  exigir(
    idPositivo(r.body.ponto_id) && motivo.length >= 10 && motivo.length <= 2000,
    "Informe um ponto válido e um feedback entre 10 e 2000 caracteres",
  );
  return {
    mensagem: "Feedback enviado com sucesso",
    feedback: primeiro(
      await ctx.db.query("feedback.criar", u.id, id(r.body.ponto_id), motivo),
      "Ponto de coleta não encontrado",
    ),
  };
}

function coordenada(valor: unknown, limite: number): boolean {
  return (
    (typeof valor === "number" || typeof valor === "string") &&
    String(valor).trim() !== "" &&
    Number.isFinite(numero(valor)) &&
    Math.abs(numero(valor)) <= limite
  );
}

/** GET /pontos/:id/mapa — links do Google Maps para um ponto homologado e ativo. */
export async function consultarMapa(ctx: Contexto, r: Entrada): Promise<Registro> {
  exigir(idPositivo(r.params.id), "ID do ponto inválido");
  const ponto = {
    ...primeiro(await ctx.db.query("mapas.buscarPontoPublico", id(r.params.id)), "Ponto de coleta não encontrado"),
  };
  if (!coordenada(ponto.latitude, 90) || !coordenada(ponto.longitude, 180))
    throw new ApiError(422, "Ponto de coleta sem coordenadas válidas");
  const latitude = numero(ponto.latitude);
  const longitude = numero(ponto.longitude);
  ponto.latitude = latitude;
  ponto.longitude = longitude;
  return {
    ponto,
    links: criarLinksMapa(latitude, longitude),
    street_view: { disponibilidade: "NAO_VERIFICADA" },
  };
}

/** GET /admin/historico — auditoria paginada por perfil, com busca textual opcional. */
export async function listarHistorico(ctx: Contexto, r: Entrada): Promise<Registro> {
  const perfil = aparar(r.query.perfil).toUpperCase();
  const busca = aparar(r.query.busca);
  const pagina = numero(ou(r.query.pagina, 1));
  const limite = numero(ou(r.query.limite, 20));
  exigir(["ADMINISTRADOR", "GESTOR"].includes(perfil), "Informe o perfil ADMINISTRADOR ou GESTOR.");
  exigir(pagina >= 1 && pagina <= MAX_SAFE_ID && Number.isInteger(pagina), "Página inválida.");
  exigir(limite >= 1 && limite <= 100 && Number.isInteger(limite), "O limite deve estar entre 1 e 100.");
  exigir(busca.length <= 200, "A pesquisa deve ter no máximo 200 caracteres.");
  const variante = busca === "" ? "semBusca" : "comBusca";
  const params: unknown[] = [perfil];
  if (busca !== "") params.push(`%${busca}%`);
  const [contagem] = await ctx.db.query(`historico.total.${variante}`, ...params);
  const total = Number(contagem?.total ?? 0);
  const atividades = await ctx.db.query(`historico.listar.${variante}`, ...params, limite, (pagina - 1) * limite);
  return { perfil, pagina, limite, total, total_paginas: Math.ceil(total / limite), atividades };
}
