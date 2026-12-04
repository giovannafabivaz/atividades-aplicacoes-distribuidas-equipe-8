/**
 * Cadastro e edição de pontos de coleta pelo gestor (seus pontos) e pelo administrador
 * (qualquer ponto, escolhendo o gestor), com materiais aceitos e auditoria.
 */
import { ApiError, type Entrada, type Registro, type Usuario } from "../http/tipos";
import { registrarAuditoria } from "./auditoria";
import type { Contexto } from "./contexto";
import { aparar, envelope, exigir, id, idPositivo, numero, primeiro, selecionar, texto } from "./valores";

type Modo = "publico" | "gestor" | "admin";

interface DadosPonto {
  nome: string;
  tipo: string;
  endereco: string;
  latitude: number;
  longitude: number;
  capacidade: number;
}

function lerDados(r: Entrada, editar: boolean, mensagem: string): DadosPonto {
  const dados: DadosPonto = {
    nome: aparar(r.body.nome),
    tipo: aparar(r.body.tipo_entidade),
    endereco: aparar(r.body.endereco),
    latitude: numero(r.body.latitude),
    longitude: numero(r.body.longitude),
    capacidade: numero(r.body.capacidade_recebimento),
  };
  exigir(
    (!editar || idPositivo(r.params.id)) &&
      dados.nome !== "" &&
      dados.tipo !== "" &&
      dados.endereco !== "" &&
      r.body.latitude != null &&
      r.body.longitude != null &&
      Number.isFinite(dados.latitude) &&
      Math.abs(dados.latitude) <= 90 &&
      Number.isFinite(dados.longitude) &&
      Math.abs(dados.longitude) <= 180 &&
      Number.isFinite(dados.capacidade) &&
      dados.capacidade >= 0 &&
      Number.isInteger(dados.capacidade),
    mensagem,
  );
  return dados;
}

function mensagemInvalido(modo: Modo, editar: boolean): string {
  if (modo === "publico") return "Dados do ponto de coleta inválidos";
  if (modo === "admin")
    return editar
      ? "Preencha corretamente os dados do ponto de coleta."
      : "Preencha todos os campos e selecione os materiais aceitos.";
  return editar
    ? "Preencha corretamente os dados e materiais aceitos."
    : "Preencha todos os campos e selecione ao menos um material aceito.";
}

/** POST /pontos (rota antiga do gestor, sem materiais). */
export async function cadastrarPontoPublico(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const d = lerDados(r, false, mensagemInvalido("publico", false));
  return envelope(
    "Ponto cadastrado e aguardando homologação",
    "ponto",
    await ctx.db.query("pontos.cadastrarPontoResultado", u.id, d.nome, d.tipo, d.endereco, d.longitude, d.latitude, d.capacidade),
  );
}

/** Chaves do catálogo SQL usadas em cada combinação de perfil e operação. */
const SQL = {
  gestor: {
    cadastrar: {
      gestor: "gestor.cadastrarMeuPontoGestor",
      tipo: "gestor.cadastrarMeuPontoTipo",
      categorias: "gestor.cadastrarMeuPontoCategorias",
      gravar: "gestor.cadastrarMeuPontoInsercao",
      vincular: "gestor.cadastrarMeuPontoConsulta5",
    },
    editar: {
      existente: "gestor.editarMeuPontoExistente",
      anteriores: "gestor.editarMeuPontoMateriaisAnteriores",
      tipo: "gestor.editarMeuPontoTipo",
      categorias: "gestor.editarMeuPontoCategorias",
      gravar: "gestor.editarMeuPontoAtualizado",
      desvincular: "gestor.editarMeuPontoConsulta6",
      vincular: "gestor.editarMeuPontoConsulta7",
    },
  },
  admin: {
    cadastrar: {
      gestor: "admin.cadastrarPontoAdminGestor",
      categorias: "admin.cadastrarPontoAdminCategorias",
      gravar: "admin.cadastrarPontoAdminInsercao",
      vincular: "admin.cadastrarPontoAdminConsulta4",
    },
    editar: {
      existente: "admin.editarPontoAdminPontoExistente",
      anteriores: "admin.editarPontoAdminMateriaisAnteriores",
      gestor: "admin.editarPontoAdminGestor",
      tipo: "admin.editarPontoAdminTipoCadastrado",
      categorias: "admin.editarPontoAdminCategorias",
      gravar: "admin.editarPontoAdminAtualizacao",
      desvincular: "admin.editarPontoAdminConsulta7",
      vincular: "admin.editarPontoAdminConsulta8",
    },
  },
} as const;

/** Cadastro (editar = false) ou edição de ponto pelo gestor ou pelo administrador. */
export async function salvarPonto(
  ctx: Contexto,
  r: Entrada,
  u: Usuario,
  modo: "gestor" | "admin",
  editar: boolean,
): Promise<Registro> {
  const admin = modo === "admin";
  const invalido = mensagemInvalido(modo, editar);
  const d = lerDados(r, editar, invalido);
  const lista = r.body.materiais;
  exigir(
    (!admin || idPositivo(r.body.gestor_id)) &&
      r.body.latitude !== "" &&
      r.body.longitude !== "" &&
      r.body.capacidade_recebimento != null &&
      r.body.capacidade_recebimento !== "" &&
      d.tipo.length <= 50 &&
      Array.isArray(lista) &&
      lista.length > 0 &&
      lista.every((v) => aparar(v) !== ""),
    invalido,
  );
  const materiais = [...new Set((lista as unknown[]).map((v) => (admin ? texto(v) : aparar(v))))];
  const gestor = admin ? id(r.body.gestor_id) : u.id;
  const pontoIdEditado = editar ? id(r.params.id) : 0;

  return ctx.db.transacao(async () => {
    let antes: Registro | null = null;
    let antigos: Registro[] = [];
    if (editar) {
      const sql = SQL[modo].editar;
      antes = primeiro(
        admin ? await ctx.db.query(sql.existente, pontoIdEditado) : await ctx.db.query(sql.existente, pontoIdEditado, u.id),
        admin ? "Ponto de coleta não encontrado." : "Ponto não encontrado entre seus pontos vinculados.",
      );
      antigos = await ctx.db.query(sql.anteriores, pontoIdEditado);
    }

    // Gestor homologado: conferido no cadastro (gestor e admin) e na edição pelo admin.
    if (admin || !editar) {
      const chave = admin
        ? editar ? SQL.admin.editar.gestor : SQL.admin.cadastrar.gestor
        : SQL.gestor.cadastrar.gestor;
      if ((await ctx.db.query(chave, gestor)).length === 0)
        throw new ApiError(
          admin ? 400 : 403,
          admin ? "Selecione um gestor homologado válido." : "Somente gestores homologados podem cadastrar pontos.",
        );
    }

    // Tipo de entidade cadastrado: conferido sempre, exceto no cadastro pelo admin.
    if (!admin || editar) {
      const chave = admin ? SQL.admin.editar.tipo : editar ? SQL.gestor.editar.tipo : SQL.gestor.cadastrar.tipo;
      exigir(
        (await ctx.db.query(chave, d.tipo)).length > 0,
        admin
          ? "O tipo de entidade selecionado não existe."
          : editar
            ? "Tipo de entidade não cadastrado."
            : "O tipo de entidade selecionado não está cadastrado.",
      );
    }

    const sql = editar ? SQL[modo].editar : SQL[modo].cadastrar;
    const categorias = await ctx.db.query(sql.categorias, materiais);
    exigir(
      categorias.length === materiais.length,
      admin
        ? editar
          ? "Um ou mais materiais selecionados não existem."
          : "Uma ou mais categorias de material não existem no banco."
        : editar
          ? "Um ou mais materiais não estão cadastrados."
          : "Um ou mais materiais selecionados não existem no catálogo.",
    );

    const params: unknown[] = [];
    if (!editar || admin) params.push(gestor);
    params.push(d.nome, d.tipo, d.endereco, d.longitude, d.latitude, d.capacidade);
    if (editar) {
      params.push(pontoIdEditado);
      if (!admin) params.push(u.id);
    }
    const resultado = await ctx.db.query(sql.gravar, ...params);
    const p = resultado[0] ?? {};
    const pontoId = editar ? pontoIdEditado : Number(p.id);
    if (editar) await ctx.db.query(SQL[modo].editar.desvincular, pontoId);
    for (const categoria of categorias) await ctx.db.query(sql.vincular, pontoId, categoria.id);

    const depois: Registro = { ...p, materiais: categorias.map((c) => c.nome) };
    if (antes) antes = { ...antes, materiais: antigos.map((c) => c.nome) };
    const descricao = admin
      ? `Ponto de coleta ${String(p.nome)} (#${pontoId}) ${editar ? "editado." : "cadastrado."}`
      : `Gestor ${editar ? "editou" : "cadastrou"} o ponto de coleta "${String(p.nome)}" (#${pontoId}).`;
    await registrarAuditoria(ctx.db, u, {
      acao: editar ? "EDITAR_PONTO" : "CADASTRAR_PONTO",
      entidade: "PONTO_COLETA",
      registroId: pontoId,
      descricao,
      antes,
      depois,
    });
    return {
      mensagem: editar
        ? admin ? "Ponto de coleta atualizado com sucesso." : "Ponto atualizado com sucesso."
        : "Ponto cadastrado e enviado para homologação.",
      ponto: depois,
    };
  });
}

/** PATCH /gestor/pontos/:id/ativo — gestor ativa ou desativa um ponto homologado seu. */
export async function alterarAtivo(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  exigir(idPositivo(r.params.id), "Identificador do ponto inválido.");
  const pontoId = id(r.params.id);
  const ativo = r.body.ativo;
  exigir(typeof ativo === "boolean", "Informe ativo como true ou false.");
  const semPermissao = "Ponto não encontrado, não homologado ou sem permissão para alteração.";
  return ctx.db.transacao(async () => {
    const [antes] = await ctx.db.query("gestor.alterarStatusAtivoMeuPontoExistente", pontoId, u.id);
    if (!antes) throw new ApiError(403, semPermissao);
    const [p] = await ctx.db.query("gestor.alterarStatusAtivoMeuPontoResultado", ativo, pontoId, u.id);
    if (!p) throw new ApiError(403, semPermissao);
    await registrarAuditoria(ctx.db, u, {
      acao: ativo ? "ATIVAR_PONTO" : "DESATIVAR_PONTO",
      entidade: "PONTO_COLETA",
      registroId: pontoId,
      descricao: `Gestor ${ativo ? "ativou" : "desativou"} o ponto de coleta "${String(p.nome)}" (#${pontoId}).`,
      antes: selecionar(antes, "nome", "gestor_id", "status_homologacao", "ativo"),
      depois: selecionar(p, "nome", "gestor_id", "status_homologacao", "ativo"),
    });
    return {
      mensagem: ativo ? "Ponto de coleta ativado com sucesso." : "Ponto de coleta desativado com sucesso.",
      ponto: p,
    };
  });
}
